-- ============================================================
-- TELEMEDICINA - PKG_SCHEDULER
-- Algoritmul de programare automata a consultatiilot
-- ============================================================

CREATE OR REPLACE PACKAGE PKG_SCHEDULER AS

    PROCEDURE GASESTE_SI_CREEAZA_PROGRAMARE(
        p_request_id        IN  VARCHAR2,
        p_nivel_complexitate IN NUMBER,
        p_programare_id     OUT VARCHAR2,
        p_doctor_id         OUT VARCHAR2,
        p_data_ora_start    OUT TIMESTAMP,
        p_durata_minute     OUT NUMBER,
        p_mesaj             OUT VARCHAR2
    );

    FUNCTION CALCULEAZA_DURATA(p_nivel IN NUMBER, p_nr_afectiuni IN NUMBER) RETURN NUMBER;

END PKG_SCHEDULER;
/

CREATE OR REPLACE PACKAGE BODY PKG_SCHEDULER AS

    -- --------------------------------------------------------
    -- Calculeaza durata consultatie in minute
    -- --------------------------------------------------------
    FUNCTION CALCULEAZA_DURATA(p_nivel IN NUMBER, p_nr_afectiuni IN NUMBER) RETURN NUMBER IS
        v_durata NUMBER;
    BEGIN
        CASE p_nivel
            WHEN 1 THEN v_durata := 10;
            WHEN 2 THEN v_durata := 20;
            WHEN 3 THEN v_durata := 30;
            ELSE        v_durata := 15;
        END CASE;
        -- Adauga 10 minute pentru pacienti cu istoric bogat
        IF p_nr_afectiuni >= 3 THEN
            v_durata := v_durata + 10;
        END IF;
        RETURN v_durata;
    END;

    -- --------------------------------------------------------
    -- Gaseste primul slot liber si creeaza programarea
    -- --------------------------------------------------------
    PROCEDURE GASESTE_SI_CREEAZA_PROGRAMARE(
        p_request_id         IN  VARCHAR2,
        p_nivel_complexitate IN  NUMBER,
        p_programare_id      OUT VARCHAR2,
        p_doctor_id          OUT VARCHAR2,
        p_data_ora_start     OUT TIMESTAMP,
        p_durata_minute      OUT NUMBER,
        p_mesaj              OUT VARCHAR2
    ) IS
        v_pacient_id    VARCHAR2(36);
        v_nr_afectiuni  NUMBER := 0;
        v_durata        NUMBER;
        v_gasit         BOOLEAN := FALSE;
        v_prog_id       VARCHAR2(36);

        -- Cautam in urmatoarele 7 zile
        v_data_start    DATE := TRUNC(SYSDATE);
        v_data_maxima   DATE := TRUNC(SYSDATE) + 7;

        -- Slot curent evaluat
        v_slot_start    TIMESTAMP;
        v_slot_sfarsit  TIMESTAMP;
        v_doctor_id     VARCHAR2(36);

        -- Interval de 10 min intre programari
        INTERVAL_MINIM  CONSTANT NUMBER := 10;

        CURSOR c_doctori (p_zi IN NUMBER, p_ora_start IN NUMBER, p_ora_sfarsit IN NUMBER) IS
            SELECT d.ID, pd.ORA_START, pd.ORA_SFARSIT
            FROM   DOCTOR d
            JOIN   PROGRAM_DOCTOR pd ON pd.DOCTOR_ID = d.ID
            WHERE  d.ACTIV = 1
              AND  pd.ZI_SAPTAMANA = p_zi
              AND  pd.ORA_START <= p_ora_start
              AND  pd.ORA_SFARSIT >= p_ora_sfarsit
            ORDER BY pd.ORA_START;

        -- Verifica daca un doctor e liber intr-un interval
        FUNCTION DOCTOR_LIBER(p_doc_id IN VARCHAR2, p_start IN TIMESTAMP, p_sfarsit IN TIMESTAMP)
        RETURN BOOLEAN IS
            v_cnt NUMBER;
        BEGIN
            SELECT COUNT(*) INTO v_cnt
            FROM   PROGRAMARE
            WHERE  DOCTOR_ID = p_doc_id
              AND  STARE NOT IN ('ANULATA')
              AND  NOT (DATA_ORA_SFARSIT + INTERVAL_MINIM/1440 <= p_start
                   OR  DATA_ORA_START >= p_sfarsit + INTERVAL_MINIM/1440);
            RETURN v_cnt = 0;
        END;

    BEGIN
        -- Preia pacientul si calculeaza durata
        SELECT cr.PACIENT_ID INTO v_pacient_id
        FROM   CONSULTATIE_REQUEST cr WHERE cr.ID = p_request_id;

        SELECT COUNT(*) INTO v_nr_afectiuni
        FROM   AFECTIUNE_CRONICA WHERE PACIENT_ID = v_pacient_id;

        v_durata := CALCULEAZA_DURATA(p_nivel_complexitate, v_nr_afectiuni);

        -- Iteratie pe zile
        <<loop_zile>>
        FOR v_zi_offset IN 0..6 LOOP
            EXIT loop_zile WHEN v_gasit;
            v_data_start := TRUNC(SYSDATE) + v_zi_offset;

            DECLARE
                v_zi_saptamana NUMBER;
                -- Ora de inceput cautare: daca e azi incepem de la ora curenta, altfel de la 0
                v_ora_inceput  NUMBER;
            BEGIN
                v_zi_saptamana := TO_NUMBER(TO_CHAR(v_data_start, 'D'));
                -- Oracle TO_CHAR D: 1=duminica, 2=luni ... 7=sambata
                -- Normalizare la 1=luni
                v_zi_saptamana := MOD(v_zi_saptamana - 2 + 7, 7) + 1;

                IF v_zi_offset = 0 THEN
                    v_ora_inceput := TO_NUMBER(TO_CHAR(SYSDATE,'HH24')) + TO_NUMBER(TO_CHAR(SYSDATE,'MI'))/60 + 0.5;
                ELSE
                    v_ora_inceput := 0;
                END IF;

                -- Iteratie pe toti doctorii disponibili in aceasta zi
                FOR rec_doc IN (
                    SELECT d.ID as DOCTOR_ID, pd.ORA_START, pd.ORA_SFARSIT
                    FROM   DOCTOR d
                    JOIN   PROGRAM_DOCTOR pd ON pd.DOCTOR_ID = d.ID
                    WHERE  d.ACTIV = 1
                      AND  pd.ZI_SAPTAMANA = v_zi_saptamana
                      AND  pd.ORA_SFARSIT > GREATEST(v_ora_inceput, pd.ORA_START)
                    ORDER BY pd.ORA_START, d.ID
                ) LOOP
                    EXIT loop_zile WHEN v_gasit;

                    -- Incepem cautarea de la ora disponibila
                    DECLARE
                        v_ora_crt NUMBER := GREATEST(v_ora_inceput, rec_doc.ORA_START);
                        v_ora_max NUMBER := rec_doc.ORA_SFARSIT - v_durata/60;
                    BEGIN
                        WHILE v_ora_crt <= v_ora_max AND NOT v_gasit LOOP
                            v_slot_start  := v_data_start +
                                             TRUNC(v_ora_crt) / 24 +
                                             MOD(ROUND(v_ora_crt * 60), 60) / 1440;
                            v_slot_sfarsit := v_slot_start + v_durata / 1440;

                            IF DOCTOR_LIBER(rec_doc.DOCTOR_ID, v_slot_start, v_slot_sfarsit) THEN
                                v_gasit     := TRUE;
                                v_doctor_id := rec_doc.DOCTOR_ID;
                            END IF;

                            v_ora_crt := v_ora_crt + v_durata/60 + INTERVAL_MINIM/60;
                        END LOOP;
                    END;
                END LOOP;
            END;
        END LOOP loop_zile;

        IF NOT v_gasit THEN
            p_mesaj := 'Nu s-a gasit slot liber in urmatoarele 7 zile. Contactati administratorul.';
            RETURN;
        END IF;

        -- Creeaza programarea
        v_prog_id := SYS_GUID();
        INSERT INTO PROGRAMARE (ID, REQUEST_ID, DOCTOR_ID, DATA_ORA_START, DATA_ORA_SFARSIT, DURATA_MINUTE, STARE)
        VALUES (v_prog_id, p_request_id, v_doctor_id, v_slot_start, v_slot_sfarsit, v_durata, 'CONFIRMATA');

        -- Actualizeaza request
        UPDATE CONSULTATIE_REQUEST SET STARE = 'PROGRAMAT' WHERE ID = p_request_id;

        COMMIT;

        p_programare_id  := v_prog_id;
        p_doctor_id      := v_doctor_id;
        p_data_ora_start := v_slot_start;
        p_durata_minute  := v_durata;
        p_mesaj          := 'Programare creata cu succes.';

    EXCEPTION
        WHEN OTHERS THEN
            ROLLBACK;
            p_mesaj := 'Eroare la programare: ' || SQLERRM;
            RAISE;
    END GASESTE_SI_CREEAZA_PROGRAMARE;

END PKG_SCHEDULER;
/
