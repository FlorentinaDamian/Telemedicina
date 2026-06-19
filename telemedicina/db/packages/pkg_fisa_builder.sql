-- ============================================================
-- TELEMEDICINA - PKG_FISA_BUILDER (v2)
-- Construieste JSON-ul cu intrebarile fisei medicale
-- Primeste acum SI contextul din istoricul anterior al pacientului
-- ============================================================

CREATE OR REPLACE PACKAGE PKG_FISA_BUILDER AS
    FUNCTION CONSTRUIESTE_JSON(
        p_template          IN VARCHAR2,
        p_varsta            IN NUMBER,
        p_este_copil        IN NUMBER,
        -- Afectiuni cronice declarate de pacient
        p_are_diabet        IN NUMBER,
        p_are_hta           IN NUMBER,
        p_are_digestiv      IN NUMBER,
        p_are_alergie       IN NUMBER,
        p_are_cardiac       IN NUMBER     DEFAULT 0,
        p_are_respirator    IN NUMBER     DEFAULT 0,
        -- Context din istoricul medical anterior (consultatii + retete)
        p_nr_consultatii    IN NUMBER     DEFAULT 0,
        p_diag_anterior_1   IN VARCHAR2   DEFAULT NULL,
        p_diag_anterior_2   IN VARCHAR2   DEFAULT NULL,
        p_reteta_recenta    IN VARCHAR2   DEFAULT NULL,
        p_zile_de_la_ultima IN NUMBER     DEFAULT NULL
    ) RETURN CLOB;
END PKG_FISA_BUILDER;
/

CREATE OR REPLACE PACKAGE BODY PKG_FISA_BUILDER AS

    PROCEDURE ADD_TEXT(p_json IN OUT CLOB, p_id IN VARCHAR2, p_text IN VARCHAR2, p_obligatoriu IN NUMBER DEFAULT 1) IS
    BEGIN
        IF LENGTH(p_json) > 10 THEN DBMS_LOB.APPEND(p_json, TO_CLOB(',')); END IF;
        DBMS_LOB.APPEND(p_json, TO_CLOB(
            '{"id":"' || p_id || '","tip":"TEXT_LIBER","text":"' || p_text || '","obligatoriu":' || p_obligatoriu || '}'
        ));
    END;

    PROCEDURE ADD_GRILA(p_json IN OUT CLOB, p_id IN VARCHAR2, p_text IN VARCHAR2,
                        p_optiuni IN VARCHAR2, p_obligatoriu IN NUMBER DEFAULT 1) IS
    BEGIN
        IF LENGTH(p_json) > 10 THEN DBMS_LOB.APPEND(p_json, TO_CLOB(',')); END IF;
        DBMS_LOB.APPEND(p_json, TO_CLOB(
            '{"id":"' || p_id || '","tip":"GRILA","text":"' || p_text ||
            '","optiuni":[' || p_optiuni || '],"obligatoriu":' || p_obligatoriu || '}'
        ));
    END;

    PROCEDURE ADD_CHECK(p_json IN OUT CLOB, p_id IN VARCHAR2, p_text IN VARCHAR2) IS
    BEGIN
        IF LENGTH(p_json) > 10 THEN DBMS_LOB.APPEND(p_json, TO_CLOB(',')); END IF;
        DBMS_LOB.APPEND(p_json, TO_CLOB(
            '{"id":"' || p_id || '","tip":"CHECKBOX","text":"' || p_text || '","obligatoriu":0}'
        ));
    END;

    -- --------------------------------------------------------
    -- CONSTRUIESTE_JSON
    -- Genereaza setul de intrebari adaptat contextului complet:
    -- template + afectiuni cronice + istoricul consultatiilor anterioare
    -- --------------------------------------------------------
    FUNCTION CONSTRUIESTE_JSON(
        p_template          IN VARCHAR2,
        p_varsta            IN NUMBER,
        p_este_copil        IN NUMBER,
        p_are_diabet        IN NUMBER,
        p_are_hta           IN NUMBER,
        p_are_digestiv      IN NUMBER,
        p_are_alergie       IN NUMBER,
        p_are_cardiac       IN NUMBER     DEFAULT 0,
        p_are_respirator    IN NUMBER     DEFAULT 0,
        p_nr_consultatii    IN NUMBER     DEFAULT 0,
        p_diag_anterior_1   IN VARCHAR2   DEFAULT NULL,
        p_diag_anterior_2   IN VARCHAR2   DEFAULT NULL,
        p_reteta_recenta    IN VARCHAR2   DEFAULT NULL,
        p_zile_de_la_ultima IN NUMBER     DEFAULT NULL
    ) RETURN CLOB IS
        v_json CLOB;
    BEGIN
        DBMS_LOB.CREATETEMPORARY(v_json, TRUE);
        DBMS_LOB.OPEN(v_json, DBMS_LOB.LOB_READWRITE);
        DBMS_LOB.WRITEAPPEND(v_json, 1, '[');

        -- ── Intrebari comune tuturor fiselor ───────────────────
        ADD_GRILA(v_json, 'INT_INTENSITATE', 'Cum apreciati intensitatea simptomelor?',
            '"Usoare","Moderate","Severe","Foarte severe"');
        ADD_GRILA(v_json, 'INT_DEBUT', 'De cat timp aveti aceste simptome?',
            '"Sub 24 ore","1-3 zile","4-7 zile","Peste o saptamana"');
        ADD_TEXT(v_json, 'INT_TRATAMENT', 'Ati luat vreun medicament pana acum? Daca da, care?', 0);

        -- ── Bloc context istoric: afisat daca pacientul are consultatii anterioare ──
        -- Aceasta sectiune adauga intrebari bazate pe diagnosticele confirmate anterior
        IF p_nr_consultatii > 0 THEN
            -- Pacient cu istoric: intrebam daca simptomele actuale seamana cu cele anterioare
            IF p_diag_anterior_1 IS NOT NULL THEN
                ADD_CHECK(v_json, 'HIST_SIMILAR',
                    'Simptomele actuale seamana cu episodul anterior (' || SUBSTR(p_diag_anterior_1, 1, 80) || ')');
            END IF;
            IF p_zile_de_la_ultima IS NOT NULL AND p_zile_de_la_ultima <= 30 THEN
                ADD_GRILA(v_json, 'HIST_EVOLUTIE',
                    'Fata de ultima consultatie (acum ' || TO_CHAR(TRUNC(p_zile_de_la_ultima)) || ' zile), simptomele sunt:',
                    '"La fel","Mai usoare","Mai severe","Simptome noi"');
            END IF;
            IF p_reteta_recenta IS NOT NULL THEN
                ADD_CHECK(v_json, 'HIST_RETETA',
                    'Ati urmat tratamentul prescris anterior (' || SUBSTR(p_reteta_recenta, 1, 60) || ')');
                ADD_TEXT(v_json, 'HIST_RETETA_EFT', 'Cum a evoluat starea dumneavoastra dupa tratamentul anterior?', 0);
            END IF;
        END IF;

        -- ── Intrebari specifice template-ului ─────────────────
        IF p_template = 'URGENTA_APENDICITA' THEN
            ADD_GRILA(v_json, 'APP_LOC', 'Unde este localizata durerea abdominala?',
                '"Difuz","Dreapta jos (fosa iliaca dreapta)","Stanga jos","Centru","Periombilical"');
            ADD_GRILA(v_json, 'APP_INTENS', 'Durerea s-a intensificat in ultimele ore?',
                '"Da, mult","Da, putin","Ramane la fel","A scazut"');
            ADD_CHECK(v_json, 'APP_MERS', 'Durerea se accentueaza la mers sau la apasarea abdomenului');
            ADD_CHECK(v_json, 'APP_FEBRA_MARE', 'Aveti temperatura peste 38.5 grade C');
            ADD_TEXT(v_json, 'APP_OBS', 'Alte simptome observate', 0);

        ELSIF p_template = 'TOXIINFECTIE_GRIPA_DIGESTIV' THEN
            ADD_GRILA(v_json, 'TOX_VARSATURI', 'De cate ori ati varsat in ultimele 24 ore?',
                '"0","1-2","3-5","Peste 5"');
            ADD_GRILA(v_json, 'TOX_SCAUN', 'Aveti diaree?',
                '"Nu","Da, 1-2 scaune","Da, 3-5 scaune","Da, mai mult de 5 scaune"');
            ADD_CHECK(v_json, 'TOX_MANCAT', 'Ati consumat ceva suspect in ultimele 24-48 ore');
            ADD_CHECK(v_json, 'TOX_ALTII', 'Au mai patit acelasi lucru persoane din anturajul dvs.');
            ADD_TEXT(v_json, 'TOX_MANCARE', 'Ce ati mancat in ultimele 24 ore?', 0);
            -- Pacient cu afectiune digestiva cronica sau episoade digestive anterioare
            IF p_are_digestiv > 0 THEN
                ADD_TEXT(v_json, 'TOX_CRONIC', 'Descrieti afectiunea digestiva cronica si tratamentul curent', 0);
                ADD_CHECK(v_json, 'TOX_CRONIC_AGRAVAT', 'Simptomele actuale sunt mai severe decat episoadele anterioare');
            END IF;

        ELSIF p_template = 'VIROZA_GRIPA' THEN
            ADD_GRILA(v_json, 'VIR_TEMPERATURA', 'Care este temperatura masurata?',
                '"Sub 37.5","37.5-38","38-38.9","Peste 39"');
            ADD_CHECK(v_json, 'VIR_MIALGII',  'Dureri musculare sau articulare');
            ADD_CHECK(v_json, 'VIR_ASTENIE',  'Stare de oboseala / astenie marcata');
            ADD_CHECK(v_json, 'VIR_TUSE',     'Tuse');
            ADD_CHECK(v_json, 'VIR_RINOREE',  'Nas infundat sau secretii nazale');
            ADD_CHECK(v_json, 'VIR_FARINGITA','Dureri in gat');
            IF p_are_diabet > 0 THEN
                ADD_TEXT(v_json, 'VIR_DIABET_GLICEMIE', 'Care a fost ultima valoare a glicemiei?');
            END IF;
            IF p_are_hta > 0 THEN
                ADD_TEXT(v_json, 'VIR_HTA_TA', 'Care a fost ultima valoare a tensiunii arteriale?');
            END IF;

        ELSIF p_template = 'RESPIRATOR' THEN
            ADD_GRILA(v_json, 'RESP_TUSE_TIP', 'Cum este tusea?',
                '"Uscata","Productiva cu secretii clare","Productiva cu secretii galbene/verzi","Cu sange"');
            ADD_CHECK(v_json, 'RESP_DISPNEE',  'Dificultati de respiratie / senzatie de sufocare');
            ADD_CHECK(v_json, 'RESP_WHEEZING', 'Suierat la respiratie');
            ADD_GRILA(v_json, 'RESP_SAT_O2', 'Aveti pulsoximetru? Care este saturatia O2?',
                '"Nu am pulsoximetru","Peste 95%","92-95%","Sub 92%"');
            -- Pacient cu afectiune respiratorie cronica sau episoade respiratorii anterioare
            IF p_are_respirator > 0 THEN
                ADD_GRILA(v_json, 'RESP_CRONIC_COMP', 'Fata de episoadele respiratorii anterioare, tusea actuala este:',
                    '"La fel","Mai usoara","Mai severa","Diferita (tip nou)"');
                ADD_CHECK(v_json, 'RESP_INHALATOR', 'Folositi curent inhalator sau bronhodilatator');
                ADD_TEXT(v_json, 'RESP_TRAT_CRONIC', 'Tratamentul curent pentru afectiunea respiratorie', 0);
            END IF;

        ELSIF p_template = 'CARDIAC_PULMONAR' THEN
            ADD_GRILA(v_json, 'CARD_DURERE', 'Cum descrieti durerea in piept?',
                '"Presiune/gheara","Intepatura","Arsura","Difuza"');
            ADD_CHECK(v_json, 'CARD_IRADIERE',    'Durerea iradiaza in brat, maxilar sau spate');
            ADD_CHECK(v_json, 'CARD_PALPITATII',  'Palpitatii sau bataie neregulata a inimii');
            ADD_CHECK(v_json, 'CARD_TRANSPIRATIE','Transpiratii reci');
            ADD_GRILA(v_json, 'CARD_EFORT', 'Durerea apare la efort sau in repaus?',
                '"Doar la efort","Si in repaus","Predominant in repaus"');
            -- Pacient cu diagnostic cardiac anterior confirmat
            IF p_are_cardiac > 0 THEN
                ADD_GRILA(v_json, 'CARD_COMP_ANTERIOR', 'Fata de episoadele cardiace anterioare, durerea actuala este:',
                    '"La fel ca inainte","Mai usoara","Mai severa","Simptom nou pe care nu l-am mai avut"');
                ADD_TEXT(v_json, 'CARD_MED_CRONIC', 'Medicatia cardiologica actuala (antiagregante, statine, beta-blocante etc.)', 0);
            END IF;
            IF p_are_hta > 0 THEN
                ADD_TEXT(v_json, 'CARD_HTA_TA', 'Care este tensiunea arteriala masurata acum?');
            END IF;

        ELSIF p_template IN ('COPIL_DIGESTIV_BOLI', 'COPIL_FEBRA') THEN
            ADD_GRILA(v_json, 'COP_TEMPERATURA', 'Care este temperatura copilului?',
                '"Sub 37.5","37.5-38","38-38.9","Peste 39","Peste 40"');
            ADD_CHECK(v_json, 'COP_VARSATURI',   'Varsaturi');
            ADD_CHECK(v_json, 'COP_DIAREE',      'Diaree');
            ADD_CHECK(v_json, 'COP_IRITABIL',    'Copilul este iritabil / plange mai mult decat de obicei');
            ADD_CHECK(v_json, 'COP_ALIMENTATIE', 'Refuza alimentatia / lichidele');
            ADD_CHECK(v_json, 'COP_RASH',        'Eruptie cutanata / pete pe piele');
            ADD_GRILA(v_json, 'COP_URINA', 'Diureza (urinare) in ultimele 12 ore?',
                '"Normala","Redusa","Absenta"');
            ADD_TEXT(v_json, 'COP_VACCIN',  'Vaccinurile copilului sunt la zi?');
            ADD_TEXT(v_json, 'COP_CONTACT', 'A intrat in contact cu persoane bolnave recent?', 0);
            -- Daca copilul a mai avut episoade similare (din istoricul consultatiilor)
            IF p_nr_consultatii > 0 AND p_diag_anterior_1 IS NOT NULL THEN
                ADD_CHECK(v_json, 'COP_RECURENTA', 'Copilul a mai prezentat simptome similare in ultimele 3 luni');
                ADD_TEXT(v_json, 'COP_EVOLUTIE_ANT', 'Cum a evoluat ultimul episod similar si cat a durat?', 0);
            END IF;

        ELSIF p_template = 'ALERGIC_DERMATOLOGIC' THEN
            ADD_GRILA(v_json, 'ALRG_LOCALIZARE', 'Unde este localizata eruptia?',
                '"Fata","Corp","Membre superioare","Membre inferioare","Generalizata"');
            ADD_CHECK(v_json, 'ALRG_PRURIT',   'Mancarime intensa');
            ADD_CHECK(v_json, 'ALRG_URTICARIE','Umflaturi / umflaturile se extind');
            ADD_CHECK(v_json, 'ALRG_DISPNEE',  'Dificultati de respiratie sau umflarea buzelor/limbii');
            ADD_TEXT(v_json, 'ALRG_TRIGGER', 'Ati intrat in contact cu ceva nou? (aliment, medicament, detergent)', 0);
            -- Pacient cu alergii cunoscute sau reactii alergice anterioare confirmate
            IF p_are_alergie > 0 THEN
                ADD_TEXT(v_json, 'ALRG_CUNOSCUT', 'Descrieti alergiile cunoscute si tratamentul obisnuit in caz de reactie');
                ADD_GRILA(v_json, 'ALRG_SEV_COMP', 'Fata de reactiile alergice anterioare, aceasta este:',
                    '"La fel de severa","Mai usoara","Mai severa (potential anafilaxie)"');
            END IF;

        ELSE -- GENERAL
            ADD_TEXT(v_json, 'GEN_DESCRIERE', 'Descrieti in detaliu simptomele resimtite');
            ADD_GRILA(v_json, 'GEN_AFECTAT', 'Simptomele va afecteaza activitatea zilnica?',
                '"Deloc","Partial","Complet"');
        END IF;

        -- ── Intrebari contextuale bazate pe afectiunile cronice ─
        -- (adaugate la ORICE tip de fisa, indiferent de template)
        IF p_are_diabet > 0 AND p_template NOT IN ('VIROZA_GRIPA') THEN
            ADD_TEXT(v_json, 'CRONIC_DIABET_CTRL', 'Ultima valoare a glicemiei si data masurata?', 0);
        END IF;
        IF p_are_hta > 0 AND p_template NOT IN ('VIROZA_GRIPA','CARDIAC_PULMONAR') THEN
            ADD_TEXT(v_json, 'CRONIC_HTA_TA', 'Ultima valoare a tensiunii arteriale si data masurata?', 0);
        END IF;

        -- ── Intrebari finale comune ────────────────────────────
        ADD_GRILA(v_json, 'FINAL_ALERGII_MED', 'Aveti alergii la medicamente cunoscute?',
            '"Nu","Da - Penicilina","Da - AINS","Da - altele"');
        ADD_TEXT(v_json, 'FINAL_ALTE_MED', 'Ce medicamente luati curent (tratamente cronice)?', 0);

        DBMS_LOB.WRITEAPPEND(v_json, 1, ']');
        DBMS_LOB.CLOSE(v_json);
        RETURN v_json;
    END CONSTRUIESTE_JSON;

END PKG_FISA_BUILDER;
/
