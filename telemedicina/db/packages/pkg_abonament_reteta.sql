
CREATE OR REPLACE PACKAGE PKG_ABONAMENT AS
    PROCEDURE VERIFICA_ACCES(p_pacient_id IN VARCHAR2, p_are_acces OUT NUMBER, p_motiv OUT VARCHAR2);
    PROCEDURE CREEAZA_ABONAMENT(p_pacient_id IN VARCHAR2, p_tip IN VARCHAR2,
                                p_cost IN NUMBER, p_abonament_id OUT VARCHAR2);
    PROCEDURE VERIFICA_SI_ALERTA_EXPIRARI;
END PKG_ABONAMENT;
/

CREATE OR REPLACE PACKAGE BODY PKG_ABONAMENT AS

    PROCEDURE VERIFICA_ACCES(p_pacient_id IN VARCHAR2, p_are_acces OUT NUMBER, p_motiv OUT VARCHAR2) IS
        v_cnt NUMBER;
    BEGIN
        SELECT COUNT(*) INTO v_cnt
        FROM   ABONAMENT
        WHERE  PACIENT_ID = p_pacient_id
          AND  STARE = 'ACTIV'
          AND  DATA_EXPIRARE >= TRUNC(SYSDATE);

        IF v_cnt > 0 THEN
            p_are_acces := 1;
            p_motiv     := 'Abonament activ';
        ELSE
            p_are_acces := 0;
            p_motiv     := 'Nu aveti un abonament activ. Achizitionati un abonament pentru a accesa serviciile.';
        END IF;
    END;

    PROCEDURE CREEAZA_ABONAMENT(p_pacient_id IN VARCHAR2, p_tip IN VARCHAR2,
                                p_cost IN NUMBER, p_abonament_id OUT VARCHAR2) IS
        v_id          VARCHAR2(36);
        v_data_start  DATE := TRUNC(SYSDATE);
        v_data_exp    DATE;
    BEGIN
        IF p_tip = 'LUNAR' THEN
            v_data_exp := ADD_MONTHS(v_data_start, 1);
        ELSIF p_tip = 'ANUAL' THEN
            v_data_exp := ADD_MONTHS(v_data_start, 12);
        ELSE
            RAISE_APPLICATION_ERROR(-20001, 'Tip abonament invalid');
        END IF;

        UPDATE ABONAMENT SET STARE = 'EXPIRAT'
        WHERE  PACIENT_ID = p_pacient_id AND STARE = 'ACTIV';

        v_id := SYS_GUID();
        INSERT INTO ABONAMENT (ID, PACIENT_ID, TIP, DATA_START, DATA_EXPIRARE, COST, STARE)
        VALUES (v_id, p_pacient_id, p_tip, v_data_start, v_data_exp, p_cost, 'ACTIV');

        INSERT INTO PLATA (ID, ABONAMENT_ID, DATA_PLATII, SUMA, METODA, STARE)
        VALUES (SYS_GUID(), v_id, SYSTIMESTAMP, p_cost, 'CARD_ONLINE', 'REUSIT');

        COMMIT;
        p_abonament_id := v_id;
    END;

    PROCEDURE VERIFICA_SI_ALERTA_EXPIRARI IS
    BEGIN
        UPDATE ABONAMENT SET STARE = 'EXPIRAT'
        WHERE  STARE = 'ACTIV' AND DATA_EXPIRARE < TRUNC(SYSDATE);

        UPDATE ABONAMENT SET ALERTA_TRIMISA = 0
        WHERE  STARE = 'ACTIV'
          AND  DATA_EXPIRARE BETWEEN TRUNC(SYSDATE) AND TRUNC(SYSDATE) + 7
          AND  ALERTA_TRIMISA = 1; 
        COMMIT;
    END;

END PKG_ABONAMENT;
/
CREATE OR REPLACE PACKAGE BODY PKG_RETETA AS

    PROCEDURE GENEREAZA_RETETA_AUTO(
        p_request_id    IN  VARCHAR2,
        p_fisa_id       IN  VARCHAR2,
        p_reteta_id     OUT VARCHAR2,
        p_medicamente   OUT SYS_REFCURSOR
    ) IS
        v_pacient_id  VARCHAR2(36);
        v_diagnostic  VARCHAR2(300);
        v_template    VARCHAR2(50);
        v_reteta_id   VARCHAR2(36);
    BEGIN
        SELECT cr.PACIENT_ID INTO v_pacient_id
        FROM   CONSULTATIE_REQUEST cr WHERE cr.ID = p_request_id;

        SELECT fm.DIAGNOSTIC_PROVIZORIU_1, fm.TEMPLATE_COD
        INTO   v_diagnostic, v_template
        FROM   FISA_MEDICALA fm WHERE fm.ID = p_fisa_id;

        v_reteta_id := SYS_GUID();
        INSERT INTO RETETA (ID, PACIENT_ID, EMISA_LA, DIAGNOSTIC_ASOCIAT, AUTO_GENERATA, STARE)
        VALUES (v_reteta_id, v_pacient_id, SYSTIMESTAMP, v_diagnostic, 1, 'ACTIVA');
        IF v_template IN ('VIROZA_GRIPA', 'COPIL_FEBRA') THEN
            INSERT INTO MEDICAMENT_RETETA (ID, RETETA_ID, DENUMIRE, DOZA, FRECVENTA, DURATA_ZILE, INSTRUCTIUNI)
            VALUES (SYS_GUID(), v_reteta_id, 'Paracetamol 500mg', '500mg', 'La 6 ore daca febra > 38°C', 5, 'Nu depasiti 4g/zi');
            INSERT INTO MEDICAMENT_RETETA (ID, RETETA_ID, DENUMIRE, DOZA, FRECVENTA, DURATA_ZILE, INSTRUCTIUNI)
            VALUES (SYS_GUID(), v_reteta_id, 'Vitamina C 1000mg', '1000mg', 'O data pe zi', 10, 'Dupa masa');
            INSERT INTO MEDICAMENT_RETETA (ID, RETETA_ID, DENUMIRE, DOZA, FRECVENTA, DURATA_ZILE, INSTRUCTIUNI)
            VALUES (SYS_GUID(), v_reteta_id, 'Ibuprofen 400mg', '400mg', 'La 8 ore', 3, 'La nevoie, dupa masa');

        ELSIF v_template = 'ALERGIC_DERMATOLOGIC' THEN
            INSERT INTO MEDICAMENT_RETETA (ID, RETETA_ID, DENUMIRE, DOZA, FRECVENTA, DURATA_ZILE, INSTRUCTIUNI)
            VALUES (SYS_GUID(), v_reteta_id, 'Cetirizina 10mg', '10mg', 'O data pe zi seara', 7, 'Poate cauza somnolenta');
            INSERT INTO MEDICAMENT_RETETA (ID, RETETA_ID, DENUMIRE, DOZA, FRECVENTA, DURATA_ZILE, INSTRUCTIUNI)
            VALUES (SYS_GUID(), v_reteta_id, 'Crema hidrocortison 1%', 'Aplicare locala', 'De 2 ori pe zi', 5, 'Evitati zona fetei');

        ELSIF v_template IN ('TOXIINFECTIE_GRIPA_DIGESTIV', 'COPIL_DIGESTIV_BOLI') THEN
            INSERT INTO MEDICAMENT_RETETA (ID, RETETA_ID, DENUMIRE, DOZA, FRECVENTA, DURATA_ZILE, INSTRUCTIUNI)
            VALUES (SYS_GUID(), v_reteta_id, 'Smecta (Diosmectita)', '1 plic', 'De 3 ori pe zi', 5, 'Dizolvat in apa');
            INSERT INTO MEDICAMENT_RETETA (ID, RETETA_ID, DENUMIRE, DOZA, FRECVENTA, DURATA_ZILE, INSTRUCTIUNI)
            VALUES (SYS_GUID(), v_reteta_id, 'Saruri de rehidratare orala', '200ml', 'Dupa fiecare scaun', 3, 'Hidratare abundenta');
            INSERT INTO MEDICAMENT_RETETA (ID, RETETA_ID, DENUMIRE, DOZA, FRECVENTA, DURATA_ZILE, INSTRUCTIUNI)
            VALUES (SYS_GUID(), v_reteta_id, 'Probiotice (Lactobacillus)', '1 caps', 'De 2 ori pe zi', 10, 'La 2 ore distanta de alte medicamente');

        ELSIF v_template = 'RESPIRATOR' THEN
            INSERT INTO MEDICAMENT_RETETA (ID, RETETA_ID, DENUMIRE, DOZA, FRECVENTA, DURATA_ZILE, INSTRUCTIUNI)
            VALUES (SYS_GUID(), v_reteta_id, 'Ambroxol 30mg', '30mg', 'De 3 ori pe zi', 7, 'Dupa masa, cu apa multa');
            INSERT INTO MEDICAMENT_RETETA (ID, RETETA_ID, DENUMIRE, DOZA, FRECVENTA, DURATA_ZILE, INSTRUCTIUNI)
            VALUES (SYS_GUID(), v_reteta_id, 'Spray nazal cu apa de mare', '2 pufuri/nara', 'De 3-4 ori pe zi', 7, 'Curata nasul inainte de administrare');
            INSERT INTO MEDICAMENT_RETETA (ID, RETETA_ID, DENUMIRE, DOZA, FRECVENTA, DURATA_ZILE, INSTRUCTIUNI)
            VALUES (SYS_GUID(), v_reteta_id, 'Vitamina C 500mg', '500mg', 'De 2 ori pe zi', 10, 'Dupa masa');

        ELSIF v_template = 'GENERAL' THEN
            INSERT INTO MEDICAMENT_RETETA (ID, RETETA_ID, DENUMIRE, DOZA, FRECVENTA, DURATA_ZILE, INSTRUCTIUNI)
            VALUES (SYS_GUID(), v_reteta_id, 'Vitamina C 1000mg', '1000mg', 'O data pe zi', 10, 'Dupa masa, creste imunitatea');
            INSERT INTO MEDICAMENT_RETETA (ID, RETETA_ID, DENUMIRE, DOZA, FRECVENTA, DURATA_ZILE, INSTRUCTIUNI)
            VALUES (SYS_GUID(), v_reteta_id, 'Paracetamol 500mg', '500mg', 'La nevoie, la 6 ore', 3, 'Maxim 4g/zi, nu luati pe stomacul gol');
            INSERT INTO MEDICAMENT_RETETA (ID, RETETA_ID, DENUMIRE, DOZA, FRECVENTA, DURATA_ZILE, INSTRUCTIUNI)
            VALUES (SYS_GUID(), v_reteta_id, 'Spray nazal decongestiv', '2 pufuri/nara', 'De 2-3 ori pe zi', 5, 'Nu folositi mai mult de 5 zile consecutiv');
        ELSIF v_template = 'CARDIAC_PULMONAR' THEN
            INSERT INTO MEDICAMENT_RETETA (ID, RETETA_ID, DENUMIRE, DOZA, FRECVENTA, DURATA_ZILE, INSTRUCTIUNI)
            VALUES (SYS_GUID(), v_reteta_id, 'Aspirina 100mg', '100mg', 'O data pe zi', 1, 'Doar pana la consultatie. Prezentati-va urgent la medic.');

        ELSE
            INSERT INTO MEDICAMENT_RETETA (ID, RETETA_ID, DENUMIRE, DOZA, FRECVENTA, DURATA_ZILE, INSTRUCTIUNI)
            VALUES (SYS_GUID(), v_reteta_id, 'Vitamina C 500mg', '500mg', 'O data pe zi', 7, 'Dupa masa');
            INSERT INTO MEDICAMENT_RETETA (ID, RETETA_ID, DENUMIRE, DOZA, FRECVENTA, DURATA_ZILE, INSTRUCTIUNI)
            VALUES (SYS_GUID(), v_reteta_id, 'Paracetamol 500mg', '500mg', 'La nevoie, la 6 ore', 3, 'Maxim 4 comprimate pe zi');
        END IF;

        UPDATE CONSULTATIE_REQUEST SET STARE = 'RETETA_AUTO' WHERE ID = p_request_id;
        COMMIT;

        p_reteta_id := v_reteta_id;
        OPEN p_medicamente FOR
            SELECT DENUMIRE, DOZA, FRECVENTA, DURATA_ZILE, INSTRUCTIUNI
            FROM   MEDICAMENT_RETETA WHERE RETETA_ID = v_reteta_id;

    EXCEPTION
        WHEN OTHERS THEN ROLLBACK; RAISE;
    END GENEREAZA_RETETA_AUTO;

    PROCEDURE EMITE_RETETA_DOCTOR(
        p_consultatie_id IN  VARCHAR2,
        p_diagnostic     IN  VARCHAR2,
        p_medicamente    IN  SYS_REFCURSOR,
        p_reteta_id      OUT VARCHAR2
    ) IS
        v_pacient_id VARCHAR2(36);
        v_reteta_id  VARCHAR2(36);
    BEGIN
        SELECT p.ID INTO v_pacient_id
        FROM   CONSULTATIE_ONLINE co
        JOIN   PROGRAMARE pr ON pr.ID = co.PROGRAMARE_ID
        JOIN   CONSULTATIE_REQUEST cr ON cr.ID = pr.REQUEST_ID
        JOIN   PACIENT p ON p.ID = cr.PACIENT_ID
        WHERE  co.ID = p_consultatie_id;

        v_reteta_id := SYS_GUID();
        INSERT INTO RETETA (ID, CONSULTATIE_ID, PACIENT_ID, EMISA_LA, DIAGNOSTIC_ASOCIAT, AUTO_GENERATA)
        VALUES (v_reteta_id, p_consultatie_id, v_pacient_id, SYSTIMESTAMP, p_diagnostic, 0);

        COMMIT;
        p_reteta_id := v_reteta_id;
    END EMITE_RETETA_DOCTOR;

END PKG_RETETA;
/