
CREATE OR REPLACE PACKAGE PKG_FISA_GENERATOR AS

    PROCEDURE GENEREAZA_FISA(
        p_request_id    IN  VARCHAR2,
        p_fisa_id       OUT VARCHAR2,
        p_template_cod  OUT VARCHAR2,
        p_intrebari_cur OUT SYS_REFCURSOR,
        p_urgenta       OUT NUMBER
    );

    PROCEDURE EVALUEAZA_FISA(
        p_fisa_id               IN  VARCHAR2,
        p_raspunsuri_json       IN  CLOB,
        p_diagnostic_1          OUT VARCHAR2,
        p_diagnostic_2          OUT VARCHAR2,
        p_nivel_complexitate    OUT NUMBER,
        p_redirectionat_urgente OUT NUMBER
    );

    FUNCTION DETECTEAZA_TEMPLATE(
        p_simptom_1  IN VARCHAR2,
        p_simptom_2  IN VARCHAR2,
        p_simptom_3  IN VARCHAR2,
        p_varsta     IN NUMBER,
        p_este_copil IN NUMBER
    ) RETURN VARCHAR2;

END PKG_FISA_GENERATOR;
/

CREATE OR REPLACE PACKAGE BODY PKG_FISA_GENERATOR AS

    FUNCTION NORM(p_simptom IN VARCHAR2) RETURN VARCHAR2 IS
    BEGIN
        RETURN UPPER(TRIM(p_simptom));
    END;

    FUNCTION DETECTEAZA_TEMPLATE(
        p_simptom_1  IN VARCHAR2,
        p_simptom_2  IN VARCHAR2,
        p_simptom_3  IN VARCHAR2,
        p_varsta     IN NUMBER,
        p_este_copil IN NUMBER
    ) RETURN VARCHAR2 IS
        v_are_febra     BOOLEAN := FALSE;
        v_are_varsaturi BOOLEAN := FALSE;
        v_are_abd       BOOLEAN := FALSE;
        v_are_cap       BOOLEAN := FALSE;
        v_are_pofta     BOOLEAN := FALSE;
        v_are_tuse      BOOLEAN := FALSE;
        v_are_chest     BOOLEAN := FALSE;
        v_are_rash      BOOLEAN := FALSE;
        v_simptome      VARCHAR2(600);
    BEGIN
        v_simptome := NORM(p_simptom_1) || '|'
                   || NORM(NVL(p_simptom_2,'')) || '|'
                   || NORM(NVL(p_simptom_3,''));

        v_are_febra     := INSTR(v_simptome,'FEBRA')       > 0
                        OR INSTR(v_simptome,'TEMPERATURA') > 0
                        OR INSTR(v_simptome,'FIERBINTE')   > 0
                        OR INSTR(v_simptome,'FRISOANE')    > 0;
        v_are_varsaturi := INSTR(v_simptome,'VARSATURI') > 0 OR INSTR(v_simptome,'GREATA')       > 0;
        v_are_abd       := INSTR(v_simptome,'ABDOMINAL')  > 0
                        OR INSTR(v_simptome,'STOMAC')      > 0
                        OR INSTR(v_simptome,'BURTA')       > 0
                        OR INSTR(v_simptome,'ABDOMEN')     > 0
                        OR INSTR(v_simptome,'BALONARE')    > 0
                        OR INSTR(v_simptome,'CRAMPE')      > 0
                        OR INSTR(v_simptome,'CONSTIPATIE') > 0
                        OR INSTR(v_simptome,'DIAREE')      > 0;
        v_are_cap       := INSTR(v_simptome,'CAP')        > 0
                        OR INSTR(v_simptome,'CEFALEE')     > 0
                        OR INSTR(v_simptome,'MIGRENA')     > 0
                        OR INSTR(v_simptome,'AMETEALA')    > 0
                        OR INSTR(v_simptome,'VERTIJ')      > 0;
        v_are_pofta     := INSTR(v_simptome,'POFTA')     > 0 OR INSTR(v_simptome,'APETIT')       > 0;
        v_are_tuse      := INSTR(v_simptome,'TUSE')        > 0
                        OR INSTR(v_simptome,'RAGUSEALA')   > 0
                        OR INSTR(v_simptome,'FARINGE')     > 0
                        OR INSTR(v_simptome,'GAT')         > 0;
        v_are_chest     := INSTR(v_simptome,'PIEPT')       > 0
                        OR INSTR(v_simptome,'TORACE')      > 0
                        OR INSTR(v_simptome,'TORACIC')     > 0
                        OR INSTR(v_simptome,'PALPITATII')  > 0
                        OR INSTR(v_simptome,'INIMA')       > 0
                        OR INSTR(v_simptome,'CARDIAC')     > 0
                        OR INSTR(v_simptome,'ANGINA')      > 0;
        v_are_rash      := INSTR(v_simptome,'RASH')        > 0
                        OR INSTR(v_simptome,'ERUPTIE')     > 0
                        OR INSTR(v_simptome,'MANCARIME')   > 0
                        OR INSTR(v_simptome,'URTICARIE')   > 0
                        OR INSTR(v_simptome,'UMFLATURA')   > 0;

        IF v_are_abd AND v_are_varsaturi AND p_varsta BETWEEN 5 AND 40 THEN
            RETURN 'URGENTA_APENDICITA';
        END IF;

       
        IF p_este_copil = 1 AND v_are_febra AND v_are_varsaturi AND v_are_pofta THEN
            RETURN 'COPIL_DIGESTIV_BOLI';
        END IF;

        IF v_are_febra AND v_are_varsaturi AND v_are_abd THEN
            RETURN 'TOXIINFECTIE_GRIPA_DIGESTIV';
        END IF;

        IF v_are_febra AND v_are_abd AND v_are_cap THEN
            RETURN 'VIROZA_GRIPA';
        END IF;

        IF v_are_febra AND v_are_tuse THEN
            RETURN 'RESPIRATOR';
        END IF;

        IF v_are_chest THEN
            RETURN 'CARDIAC_PULMONAR';
        END IF;

        IF v_are_rash THEN
            RETURN 'ALERGIC_DERMATOLOGIC';
        END IF;

        IF p_este_copil = 1 AND v_are_febra THEN
            RETURN 'COPIL_FEBRA';
        END IF;

        RETURN 'GENERAL';
    END DETECTEAZA_TEMPLATE;
    PROCEDURE PREIA_CONTEXT_ISTORIC(
        p_pacient_id            IN  VARCHAR2,
        p_nr_consultatii        OUT NUMBER,
        p_diag_anterior_1       OUT VARCHAR2,
        p_diag_anterior_2       OUT VARCHAR2,
        p_a_avut_digestiv       OUT NUMBER,
        p_a_avut_respirator     OUT NUMBER,
        p_a_avut_cardiac        OUT NUMBER,
        p_a_avut_alergic        OUT NUMBER,
        p_reteta_recenta        OUT VARCHAR2,
        p_zile_de_la_ultima     OUT NUMBER
    ) IS
        v_ultima_consultatie TIMESTAMP;
    BEGIN
        p_nr_consultatii    := 0;
        p_diag_anterior_1   := NULL;
        p_diag_anterior_2   := NULL;
        p_a_avut_digestiv   := 0;
        p_a_avut_respirator := 0;
        p_a_avut_cardiac    := 0;
        p_a_avut_alergic    := 0;
        p_reteta_recenta    := NULL;
        p_zile_de_la_ultima := NULL;
        SELECT COUNT(*)
        INTO   p_nr_consultatii
        FROM   CONSULTATIE_ONLINE co
        JOIN   PROGRAMARE pr          ON pr.ID = co.PROGRAMARE_ID
        JOIN   CONSULTATIE_REQUEST cr ON cr.ID = pr.REQUEST_ID
        WHERE  cr.PACIENT_ID = p_pacient_id
          AND  co.DIAGNOSTIC_CONFIRMAT IS NOT NULL;
        BEGIN
            SELECT DIAGNOSTIC_CONFIRMAT INTO p_diag_anterior_1
            FROM (
                SELECT co.DIAGNOSTIC_CONFIRMAT,
                       ROW_NUMBER() OVER (ORDER BY co.SFARSIT_LA DESC NULLS LAST) RN
                FROM   CONSULTATIE_ONLINE co
                JOIN   PROGRAMARE pr          ON pr.ID = co.PROGRAMARE_ID
                JOIN   CONSULTATIE_REQUEST cr ON cr.ID = pr.REQUEST_ID
                WHERE  cr.PACIENT_ID = p_pacient_id
                  AND  co.DIAGNOSTIC_CONFIRMAT IS NOT NULL
            ) WHERE RN = 1;
        EXCEPTION WHEN NO_DATA_FOUND THEN NULL;
        END;
        BEGIN
            SELECT DIAGNOSTIC_CONFIRMAT INTO p_diag_anterior_2
            FROM (
                SELECT co.DIAGNOSTIC_CONFIRMAT,
                       ROW_NUMBER() OVER (ORDER BY co.SFARSIT_LA DESC NULLS LAST) RN
                FROM   CONSULTATIE_ONLINE co
                JOIN   PROGRAMARE pr          ON pr.ID = co.PROGRAMARE_ID
                JOIN   CONSULTATIE_REQUEST cr ON cr.ID = pr.REQUEST_ID
                WHERE  cr.PACIENT_ID = p_pacient_id
                  AND  co.DIAGNOSTIC_CONFIRMAT IS NOT NULL
            ) WHERE RN = 2;
        EXCEPTION WHEN NO_DATA_FOUND THEN NULL;
        END;
        BEGIN
            SELECT 1 INTO p_a_avut_digestiv
            FROM   CONSULTATIE_ONLINE co
            JOIN   PROGRAMARE pr          ON pr.ID = co.PROGRAMARE_ID
            JOIN   CONSULTATIE_REQUEST cr ON cr.ID = pr.REQUEST_ID
            WHERE  cr.PACIENT_ID = p_pacient_id
              AND  (UPPER(co.DIAGNOSTIC_CONFIRMAT) LIKE '%GASTRO%'
                OR  UPPER(co.DIAGNOSTIC_CONFIRMAT) LIKE '%DIGESTIV%'
                OR  UPPER(co.DIAGNOSTIC_CONFIRMAT) LIKE '%TOXIINFECTIE%'
                OR  UPPER(co.DIAGNOSTIC_CONFIRMAT) LIKE '%COLITA%'
                OR  UPPER(co.DIAGNOSTIC_CONFIRMAT) LIKE '%INTESTIN%')
              AND  ROWNUM = 1;
        EXCEPTION WHEN NO_DATA_FOUND THEN NULL;
        END;
        BEGIN
            SELECT 1 INTO p_a_avut_respirator
            FROM   CONSULTATIE_ONLINE co
            JOIN   PROGRAMARE pr          ON pr.ID = co.PROGRAMARE_ID
            JOIN   CONSULTATIE_REQUEST cr ON cr.ID = pr.REQUEST_ID
            WHERE  cr.PACIENT_ID = p_pacient_id
              AND  (UPPER(co.DIAGNOSTIC_CONFIRMAT) LIKE '%BRONSIT%'
                OR  UPPER(co.DIAGNOSTIC_CONFIRMAT) LIKE '%PNEUMONIE%'
                OR  UPPER(co.DIAGNOSTIC_CONFIRMAT) LIKE '%RESPIRATOR%'
                OR  UPPER(co.DIAGNOSTIC_CONFIRMAT) LIKE '%GRIPA%'
                OR  UPPER(co.DIAGNOSTIC_CONFIRMAT) LIKE '%VIROZA%')
              AND  ROWNUM = 1;
        EXCEPTION WHEN NO_DATA_FOUND THEN NULL;
        END;
        BEGIN
            SELECT 1 INTO p_a_avut_cardiac
            FROM   CONSULTATIE_ONLINE co
            JOIN   PROGRAMARE pr          ON pr.ID = co.PROGRAMARE_ID
            JOIN   CONSULTATIE_REQUEST cr ON cr.ID = pr.REQUEST_ID
            WHERE  cr.PACIENT_ID = p_pacient_id
              AND  (UPPER(co.DIAGNOSTIC_CONFIRMAT) LIKE '%CARDIAC%'
                OR  UPPER(co.DIAGNOSTIC_CONFIRMAT) LIKE '%INFARCT%'
                OR  UPPER(co.DIAGNOSTIC_CONFIRMAT) LIKE '%CORONAR%'
                OR  UPPER(co.DIAGNOSTIC_CONFIRMAT) LIKE '%ANGINA%'
                OR  UPPER(co.DIAGNOSTIC_CONFIRMAT) LIKE '%ISCHEMIE%')
              AND  ROWNUM = 1;
        EXCEPTION WHEN NO_DATA_FOUND THEN NULL;
        END;
        BEGIN
            SELECT 1 INTO p_a_avut_alergic
            FROM   CONSULTATIE_ONLINE co
            JOIN   PROGRAMARE pr          ON pr.ID = co.PROGRAMARE_ID
            JOIN   CONSULTATIE_REQUEST cr ON cr.ID = pr.REQUEST_ID
            WHERE  cr.PACIENT_ID = p_pacient_id
              AND  (UPPER(co.DIAGNOSTIC_CONFIRMAT) LIKE '%ALERGI%'
                OR  UPPER(co.DIAGNOSTIC_CONFIRMAT) LIKE '%URTICARIE%'
                OR  UPPER(co.DIAGNOSTIC_CONFIRMAT) LIKE '%DERMATITA%'
                OR  UPPER(co.DIAGNOSTIC_CONFIRMAT) LIKE '%ANAFILAX%')
              AND  ROWNUM = 1;
        EXCEPTION WHEN NO_DATA_FOUND THEN NULL;
        END;
        BEGIN
            SELECT DIAGNOSTIC_ASOCIAT INTO p_reteta_recenta
            FROM (
                SELECT r.DIAGNOSTIC_ASOCIAT,
                       ROW_NUMBER() OVER (ORDER BY r.EMISA_LA DESC) RN
                FROM   RETETA r
                WHERE  r.PACIENT_ID = p_pacient_id
                  AND  r.DIAGNOSTIC_ASOCIAT IS NOT NULL
            ) WHERE RN = 1;
        EXCEPTION WHEN NO_DATA_FOUND THEN NULL;
        END;
        BEGIN
            SELECT INCEPUT_LA INTO v_ultima_consultatie
            FROM (
                SELECT co.INCEPUT_LA,
                       ROW_NUMBER() OVER (ORDER BY co.INCEPUT_LA DESC) RN
                FROM   CONSULTATIE_ONLINE co
                JOIN   PROGRAMARE pr          ON pr.ID = co.PROGRAMARE_ID
                JOIN   CONSULTATIE_REQUEST cr ON cr.ID = pr.REQUEST_ID
                WHERE  cr.PACIENT_ID = p_pacient_id
            ) WHERE RN = 1;
            p_zile_de_la_ultima := TRUNC(SYSDATE) - TRUNC(v_ultima_consultatie);
        EXCEPTION WHEN NO_DATA_FOUND THEN NULL;
        END;

    EXCEPTION
        WHEN OTHERS THEN NULL; 
    END PREIA_CONTEXT_ISTORIC;
    PROCEDURE GENEREAZA_FISA(
        p_request_id    IN  VARCHAR2,
        p_fisa_id       OUT VARCHAR2,
        p_template_cod  OUT VARCHAR2,
        p_intrebari_cur OUT SYS_REFCURSOR,
        p_urgenta       OUT NUMBER
    ) IS
        v_pacient_id     VARCHAR2(36);
        v_simptom_1      VARCHAR2(200);
        v_simptom_2      VARCHAR2(200);
        v_simptom_3      VARCHAR2(200);
        v_varsta         NUMBER;
        v_este_copil     NUMBER;
        v_are_diabet     NUMBER := 0;
        v_are_hta        NUMBER := 0;
        v_are_digestiv   NUMBER := 0;
        v_are_alergie    NUMBER := 0;
        v_are_cardiac    NUMBER := 0;
        v_are_respirator NUMBER := 0;
        v_nr_consultatii    NUMBER := 0;
        v_diag_anterior_1   VARCHAR2(300);
        v_diag_anterior_2   VARCHAR2(300);
        v_a_avut_digestiv   NUMBER := 0;
        v_a_avut_respirator NUMBER := 0;
        v_a_avut_cardiac    NUMBER := 0;
        v_a_avut_alergic    NUMBER := 0;
        v_reteta_recenta    VARCHAR2(300);
        v_zile_de_la_ultima NUMBER;
        v_template       VARCHAR2(50);
        v_fisa_id        VARCHAR2(36);
        v_intrebari_json CLOB;
    BEGIN
        p_urgenta := 0;
        SELECT cr.PACIENT_ID, cr.SIMPTOM_1, cr.SIMPTOM_2, cr.SIMPTOM_3,
               p.VARSTA, p.ESTE_COPIL
        INTO   v_pacient_id, v_simptom_1, v_simptom_2, v_simptom_3,
               v_varsta, v_este_copil
        FROM   CONSULTATIE_REQUEST cr
        JOIN   PACIENT p ON p.ID = cr.PACIENT_ID
        WHERE  cr.ID = p_request_id;
        SELECT COUNT(*) INTO v_are_diabet     FROM AFECTIUNE_CRONICA WHERE PACIENT_ID = v_pacient_id AND CATEGORIE = 'DIABET';
        SELECT COUNT(*) INTO v_are_hta        FROM AFECTIUNE_CRONICA WHERE PACIENT_ID = v_pacient_id AND CATEGORIE = 'HIPERTENSIUNE';
        SELECT COUNT(*) INTO v_are_digestiv   FROM AFECTIUNE_CRONICA WHERE PACIENT_ID = v_pacient_id AND CATEGORIE = 'DIGESTIV';
        SELECT COUNT(*) INTO v_are_alergie    FROM AFECTIUNE_CRONICA WHERE PACIENT_ID = v_pacient_id AND CATEGORIE = 'ALERGIE';
        SELECT COUNT(*) INTO v_are_cardiac    FROM AFECTIUNE_CRONICA WHERE PACIENT_ID = v_pacient_id AND CATEGORIE = 'CARDIAC';
        SELECT COUNT(*) INTO v_are_respirator FROM AFECTIUNE_CRONICA WHERE PACIENT_ID = v_pacient_id AND CATEGORIE = 'RESPIRATOR';
        PREIA_CONTEXT_ISTORIC(
            p_pacient_id        => v_pacient_id,
            p_nr_consultatii    => v_nr_consultatii,
            p_diag_anterior_1   => v_diag_anterior_1,
            p_diag_anterior_2   => v_diag_anterior_2,
            p_a_avut_digestiv   => v_a_avut_digestiv,
            p_a_avut_respirator => v_a_avut_respirator,
            p_a_avut_cardiac    => v_a_avut_cardiac,
            p_a_avut_alergic    => v_a_avut_alergic,
            p_reteta_recenta    => v_reteta_recenta,
            p_zile_de_la_ultima => v_zile_de_la_ultima
        );

        IF v_a_avut_digestiv   > 0 THEN v_are_digestiv   := GREATEST(v_are_digestiv, 1);   END IF;
        IF v_a_avut_respirator > 0 THEN v_are_respirator := GREATEST(v_are_respirator, 1); END IF;
        IF v_a_avut_cardiac    > 0 THEN v_are_cardiac    := GREATEST(v_are_cardiac, 1);    END IF;
        IF v_a_avut_alergic    > 0 THEN v_are_alergie    := GREATEST(v_are_alergie, 1);    END IF;
        v_template := DETECTEAZA_TEMPLATE(v_simptom_1, v_simptom_2, v_simptom_3, v_varsta, v_este_copil);

        IF v_template = 'URGENTA_APENDICITA' THEN
            p_urgenta := 1;
            UPDATE CONSULTATIE_REQUEST SET STARE = 'URGENTA' WHERE ID = p_request_id;
        END IF;
        v_intrebari_json := PKG_FISA_BUILDER.CONSTRUIESTE_JSON(
            p_template          => v_template,
            p_varsta            => v_varsta,
            p_este_copil        => v_este_copil,
            p_are_diabet        => v_are_diabet,
            p_are_hta           => v_are_hta,
            p_are_digestiv      => v_are_digestiv,
            p_are_alergie       => v_are_alergie,
            p_are_cardiac       => v_are_cardiac,
            p_are_respirator    => v_are_respirator,
            p_nr_consultatii    => v_nr_consultatii,
            p_diag_anterior_1   => v_diag_anterior_1,
            p_diag_anterior_2   => v_diag_anterior_2,
            p_reteta_recenta    => v_reteta_recenta,
            p_zile_de_la_ultima => v_zile_de_la_ultima
        );
        v_fisa_id := SYS_GUID();
        INSERT INTO FISA_MEDICALA (ID, REQUEST_ID, GENERATA_LA, TEMPLATE_COD, INTREBARI_JSON)
        VALUES (v_fisa_id, p_request_id, SYSTIMESTAMP, v_template, v_intrebari_json);

        UPDATE CONSULTATIE_REQUEST SET STARE = 'IN_EVALUARE' WHERE ID = p_request_id;

        INSERT INTO ISTORIC_PACIENT (ID, PACIENT_ID, REQUEST_ID, INREGISTRAT_LA, TIP_INTRARE)
        VALUES (SYS_GUID(), v_pacient_id, p_request_id, SYSTIMESTAMP, 'EVALUARE_AUTO');

        COMMIT;

        p_fisa_id      := v_fisa_id;
        p_template_cod := v_template;

        OPEN p_intrebari_cur FOR
            SELECT TEMPLATE_COD, INTREBARI_JSON FROM FISA_MEDICALA WHERE ID = v_fisa_id;

    EXCEPTION
        WHEN OTHERS THEN ROLLBACK; RAISE;
    END GENEREAZA_FISA;
    PROCEDURE EVALUEAZA_FISA(
        p_fisa_id               IN  VARCHAR2,
        p_raspunsuri_json       IN  CLOB,
        p_diagnostic_1          OUT VARCHAR2,
        p_diagnostic_2          OUT VARCHAR2,
        p_nivel_complexitate    OUT NUMBER,
        p_redirectionat_urgente OUT NUMBER
    ) IS
        v_template   VARCHAR2(50);
        v_pacient_id VARCHAR2(36);
        v_varsta     NUMBER;
        v_are_diabet NUMBER := 0;
        v_are_hta    NUMBER := 0;
        v_nr_afectiuni NUMBER := 0;
        v_diag_1     VARCHAR2(300);
        v_diag_2     VARCHAR2(300);
        v_nivel      NUMBER := 1;
        v_urgenta    NUMBER := 0;
        v_request_id VARCHAR2(36);
        v_nr_consultatii    NUMBER := 0;
        v_diag_anterior_1   VARCHAR2(300);
        v_diag_anterior_2   VARCHAR2(300);
        v_a_avut_digestiv   NUMBER := 0;
        v_a_avut_respirator NUMBER := 0;
        v_a_avut_cardiac    NUMBER := 0;
        v_a_avut_alergic    NUMBER := 0;
        v_reteta_recenta    VARCHAR2(300);
        v_zile_de_la_ultima NUMBER;
    BEGIN
        SELECT fm.TEMPLATE_COD, fm.REQUEST_ID INTO v_template, v_request_id
        FROM   FISA_MEDICALA fm WHERE fm.ID = p_fisa_id;

        SELECT cr.PACIENT_ID INTO v_pacient_id
        FROM   CONSULTATIE_REQUEST cr WHERE cr.ID = v_request_id;

        SELECT p.VARSTA INTO v_varsta FROM PACIENT p WHERE p.ID = v_pacient_id;

        SELECT COUNT(*) INTO v_are_diabet    FROM AFECTIUNE_CRONICA WHERE PACIENT_ID = v_pacient_id AND CATEGORIE = 'DIABET';
        SELECT COUNT(*) INTO v_are_hta       FROM AFECTIUNE_CRONICA WHERE PACIENT_ID = v_pacient_id AND CATEGORIE = 'HIPERTENSIUNE';
        SELECT COUNT(*) INTO v_nr_afectiuni  FROM AFECTIUNE_CRONICA WHERE PACIENT_ID = v_pacient_id;

        PREIA_CONTEXT_ISTORIC(
            p_pacient_id        => v_pacient_id,
            p_nr_consultatii    => v_nr_consultatii,
            p_diag_anterior_1   => v_diag_anterior_1,
            p_diag_anterior_2   => v_diag_anterior_2,
            p_a_avut_digestiv   => v_a_avut_digestiv,
            p_a_avut_respirator => v_a_avut_respirator,
            p_a_avut_cardiac    => v_a_avut_cardiac,
            p_a_avut_alergic    => v_a_avut_alergic,
            p_reteta_recenta    => v_reteta_recenta,
            p_zile_de_la_ultima => v_zile_de_la_ultima
        );
        CASE v_template
            WHEN 'URGENTA_APENDICITA' THEN
                v_diag_1 := 'Suspiciune apendicita acuta'; v_diag_2 := 'Abdomen acut chirurgical'; v_nivel := 3; v_urgenta := 1;
            WHEN 'TOXIINFECTIE_GRIPA_DIGESTIV' THEN
                v_diag_1 := 'Toxiinfectie alimentara'; v_diag_2 := 'Gripa cu manifestari digestive'; v_nivel := 2;
            WHEN 'VIROZA_GRIPA' THEN
                v_diag_1 := 'Viroza respiratorie'; v_diag_2 := 'Gripa sezoniera'; v_nivel := 1;
                IF v_are_diabet > 0 OR v_are_hta > 0 THEN v_nivel := 2; END IF;
            WHEN 'RESPIRATOR' THEN
                v_diag_1 := 'Infectie respiratorie superioara'; v_diag_2 := 'Bronsita acuta'; v_nivel := 2;
            WHEN 'CARDIAC_PULMONAR' THEN
                v_diag_1 := 'Evaluare cardiaca necesara'; v_diag_2 := 'Afectiune pulmonara posibila'; v_nivel := 3;
            WHEN 'ALERGIC_DERMATOLOGIC' THEN
                v_diag_1 := 'Reactie alergica'; v_diag_2 := 'Dermatita de contact'; v_nivel := 1;
            WHEN 'COPIL_DIGESTIV_BOLI' THEN
                v_diag_1 := 'Gastroenterita acuta virala'; v_diag_2 := 'Boala specifica copilariei (evaluare)'; v_nivel := 2;
            WHEN 'COPIL_FEBRA' THEN
                v_diag_1 := 'Infectie virala la copil'; v_diag_2 := 'Otita medie posibila'; v_nivel := 2;
            ELSE
                v_diag_1 := 'Evaluare generala necesara'; v_diag_2 := 'Sindrom viral nespecific'; v_nivel := 1;
        END CASE;
        IF v_nr_afectiuni >= 2 AND v_nivel < 3 THEN v_nivel := v_nivel + 1; END IF;
        IF (v_varsta < 3 OR v_varsta > 70) AND v_nivel < 3 THEN v_nivel := LEAST(v_nivel + 1, 3); END IF;
        IF v_template = 'RESPIRATOR' AND v_a_avut_respirator > 0 AND v_nivel < 3 THEN
            v_nivel := v_nivel + 1;
        END IF;
        IF v_template IN ('TOXIINFECTIE_GRIPA_DIGESTIV','COPIL_DIGESTIV_BOLI') AND v_a_avut_digestiv > 0 AND v_nivel < 3 THEN
            v_nivel := v_nivel + 1;
        END IF;
        IF v_template = 'ALERGIC_DERMATOLOGIC' AND v_a_avut_alergic > 0 AND v_nivel < 3 THEN
            v_nivel := v_nivel + 1;
        END IF;
        IF v_zile_de_la_ultima IS NOT NULL AND v_zile_de_la_ultima <= 7 AND v_nivel < 3 THEN
            v_nivel := LEAST(v_nivel + 1, 3);
        END IF;
        IF v_nr_consultatii >= 5 AND v_nivel < 3 THEN
            v_nivel := LEAST(v_nivel + 1, 3);
        END IF;

        UPDATE FISA_MEDICALA
        SET    RASPUNSURI_JSON          = p_raspunsuri_json,
               COMPLETATA_LA           = SYSTIMESTAMP,
               DIAGNOSTIC_PROVIZORIU_1 = v_diag_1,
               DIAGNOSTIC_PROVIZORIU_2 = v_diag_2,
               NIVEL_PRIORITATE        = v_nivel,
               REDIRECTIONAT_URGENTE   = v_urgenta
        WHERE  ID = p_fisa_id;

        UPDATE CONSULTATIE_REQUEST
        SET    NIVEL_COMPLEXITATE = v_nivel,
               STARE = CASE WHEN v_urgenta = 1 THEN 'URGENTA' ELSE STARE END
        WHERE  ID = v_request_id;

        COMMIT;

        p_diagnostic_1          := v_diag_1;
        p_diagnostic_2          := v_diag_2;
        p_nivel_complexitate    := v_nivel;
        p_redirectionat_urgente := v_urgenta;

    EXCEPTION
        WHEN OTHERS THEN ROLLBACK; RAISE;
    END EVALUEAZA_FISA;

END PKG_FISA_GENERATOR;
/