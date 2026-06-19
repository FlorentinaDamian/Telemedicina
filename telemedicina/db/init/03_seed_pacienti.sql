SET SERVEROUTPUT ON;
DECLARE
  TYPE varr IS VARRAY(1000) OF VARCHAR2(255);
  lista_nume varr := varr('Ababei','Acasandrei','Adascalitei','Afanasie','Agafitei','Agape','Aioanei','Alexandrescu','Alexandru','Alexe','Amarghioalei','Andrei','Andrici','Andronic','Anghelina','Apetrei','Apostol','Arhip','Avram','Baciu','Balan','Banu','Bejan','Bejenaru','Burlacu','Bursuc','Cazacu','Chelaru','Chiriac','Chirila','Ciobanu','Ciobotaru','Cojocariu','Cojocaru','Corduneanu','Cozma','Creanga','Cretu','Cristea','Damian','Danila','Darie','Dascalu','Diaconu','Dima','Dinu','Dogaru','Dorneanu','Dragan','Dragomir','Dumitru','Filip','Florescu','Frunza','Gavriliuc','Gherman','Grama','Grigore','Grosu','Hutanu','Iacob','Iancu','Ichim','Ilie','Ionita','Iordache','Iosub','Irimia','Lazar','Leonte','Luca','Lungu','Lupu','Maftei','Manole','Marcu','Matei','Maxim','Mazilu','Micu','Mihai','Mihaila','Miron','Moisa','Morosanu','Munteanu','Murarasu','Nechita','Nica','Nicu','Olariu','Olaru','Onu','Oprea','Pantiru','Pascaru','Patras','Petcu','Pintilie','Platon','Popa','Popescu','Popovici','Postolache','Prodan','Puiu','Radu','Rares','Razvan','Robu','Roman','Rosca','Rusu','Sandu','Sava','Simion','Stan','Stefan','Stoian','Stoica','Stoleru','Tanasa','Teodorescu','Timofte','Tofan','Toma','Turcu','Ungureanu','Ursache','Ursu','Vasilache','Vasiliu','Vicol','Vlad','Vrabie');
  lista_prenume_fete varr := varr('Adina','Alexandra','Alina','Ana','Anca','Anda','Andra','Andreea','Antonia','Bianca','Camelia','Claudia','Cristina','Daniela','Daria','Delia','Denisa','Diana','Elena','Ema','Emanuela','Gabriela','Georgiana','Ioana','Irina','Iulia','Iuliana','Larisa','Laura','Loredana','Madalina','Malina','Manuela','Maria','Mihaela','Mirela','Monica','Oana','Paula','Raluca','Sabina','Simona','Stefana','Stefania','Teodora');
  lista_prenume_baieti varr := varr('Adrian','Alex','Alexandru','Alin','Andrei','Aurelian','Bogdan','Catalin','Cezar','Ciprian','Claudiu','Codrin','Constantin','Cosmin','Cristian','Dan','Daniel','Darius','Dragos','Dumitru','Eduard','Emil','Eugen','Florin','Gabriel','George','Gheorghe','Ilie','Ioan','Ion','Ionut','Iulian','Iustin','Laurentiu','Liviu','Lucian','Marian','Marius','Matei','Mihai','Nicolae','Octavian','Ovidiu','Paul','Petru','Radu','Rares','Razvan','Robert','Sebastian','Sergiu','Silviu','Stefan','Tudor','Valentin','Vasile','Victor','Vlad','Vladut');
  
  lista_templates varr := varr('VIROZA_GRIPA', 'COPIL_FEBRA', 'ALERGIC_DERMATOLOGIC', 'TOXIINFECTIE_GRIPA_DIGESTIV', 'COPIL_DIGESTIV_BOLI', 'RESPIRATOR', 'GENERAL', 'CARDIAC_PULMONAR');
  lista_diagnostice varr := varr('Simptome de viroza respiratorie', 'Febra eruptiva in observatie', 'Dermatita alergica de contact', 'Toxiinfectie alimentara forma usoara', 'Sindrom dispeptic acut', 'Bronsita acuta tabacica', 'Sindrom febril nespecific', 'Palpitatii si dispnee de efort');
  
  v_user_id     VARCHAR2(36);
  v_pacient_id  VARCHAR2(36);
  v_req_id      VARCHAR2(36);
  v_fisa_id     VARCHAR2(36);
  v_nume        VARCHAR2(15);
  v_prenume1    VARCHAR2(30);
  v_prenume2    VARCHAR2(30);
  v_prenume_c   VARCHAR2(30);
  v_email       VARCHAR2(40);
  v_cnp         VARCHAR2(13);
  v_telefon     VARCHAR2(10);
  v_idx_temp    INT;
  v_id_doc_random VARCHAR2(36);
  
BEGIN
   DBMS_OUTPUT.PUT_LINE('=== START POPULARE AUTOMATĂ CLINICĂ ===');
   FOR i IN 1..50 LOOP
      v_nume := lista_nume(TRUNC(DBMS_RANDOM.VALUE(0, lista_nume.COUNT)) + 1);
      IF (DBMS_RANDOM.VALUE(0, 100) < 50) THEN    
         v_prenume1 := lista_prenume_fete(TRUNC(DBMS_RANDOM.VALUE(0, lista_prenume_fete.COUNT)) + 1);
         v_prenume2 := lista_prenume_fete(TRUNC(DBMS_RANDOM.VALUE(0, lista_prenume_fete.COUNT)) + 1);
      ELSE
         v_prenume1 := lista_prenume_baieti(TRUNC(DBMS_RANDOM.VALUE(0, lista_prenume_baieti.COUNT)) + 1);
         v_prenume2 := lista_prenume_baieti(TRUNC(DBMS_RANDOM.VALUE(0, lista_prenume_baieti.COUNT)) + 1);
      END IF;
      IF (DBMS_RANDOM.VALUE(0, 100) < 60) THEN  
         v_prenume_c := SUBSTR(v_prenume1 || ' ' || v_prenume2, 1, 30);
      ELSE 
         v_prenume_c := v_prenume1;
      END IF;   
      v_email := LOWER(v_nume || '.' || v_prenume1 || i);
      IF (TRUNC(DBMS_RANDOM.VALUE(0, 2)) = 0) THEN 
         v_email := SUBSTR(v_email || '@gmail.com', 1, 40);
      ELSE 
         v_email := SUBSTR(v_email || '@yahoo.com', 1, 40);
      END IF;
      v_user_id := SYS_GUID();
      INSERT INTO UTILIZATOR (ID, EMAIL, PAROLA_HASH, TIP) 
      VALUES (v_user_id, v_email, '$2a$10$placeholder_hash_random_seed', 'PACIENT');
      v_cnp := CASE WHEN DBMS_RANDOM.VALUE(0,100) < 50 THEN '1' ELSE '2' END 
               || LPAD(TRUNC(DBMS_RANDOM.VALUE(80, 99)), 2, '0') 
               || LPAD(TRUNC(DBMS_RANDOM.VALUE(1, 12)), 2, '0') 
               || LPAD(TRUNC(DBMS_RANDOM.VALUE(1, 28)), 2, '0') 
               || TRUNC(DBMS_RANDOM.VALUE(100000, 999999));
               
      v_telefon := '07' || LPAD(TRUNC(DBMS_RANDOM.VALUE(20000000, 79999999)), 8, '0');
      v_pacient_id := SYS_GUID();
      INSERT INTO PACIENT (ID, UTILIZATOR_ID, NUME, PRENUME, DATA_NASTERE, CNP, TELEFON)
      VALUES (
         v_pacient_id, 
         v_user_id, 
         v_nume, 
         v_prenume_c, 
         TO_DATE('01-01-1980', 'DD-MM-YYYY') + TRUNC(DBMS_RANDOM.VALUE(0, 7000)), 
         v_cnp, 
         v_telefon
      );
      DECLARE
         v_abonament_id VARCHAR2(36) := SYS_GUID();
         v_tip_ab VARCHAR2(10) := CASE WHEN DBMS_RANDOM.VALUE(0,100) < 70 THEN 'LUNAR' ELSE 'ANUAL' END;
         v_cost_ab NUMBER := CASE WHEN v_tip_ab = 'LUNAR' THEN 50 ELSE 450 END;
      BEGIN
         INSERT INTO ABONAMENT (ID, PACIENT_ID, TIP, DATA_START, DATA_EXPIRARE, COST, STARE)
         VALUES (v_abonament_id, v_pacient_id, v_tip_ab, TRUNC(SYSDATE) - 10, TRUNC(SYSDATE) + 20, v_cost_ab, 'ACTIV');
         
         INSERT INTO PLATA (ID, ABONAMENT_ID, SUMA, METODA, STARE)
         VALUES (SYS_GUID(), v_abonament_id, v_cost_ab, 'CARD', 'REUSIT');
      END;
      v_idx_temp := TRUNC(DBMS_RANDOM.VALUE(0, lista_templates.COUNT)) + 1;
      v_req_id := SYS_GUID();
      INSERT INTO CONSULTATIE_REQUEST (ID, PACIENT_ID, CREAT_LA, SIMPTOM_1, STARE)
      VALUES (v_req_id, v_pacient_id, SYSTIMESTAMP, lista_diagnostice(v_idx_temp), 'FINALIZAT');
      v_fisa_id := SYS_GUID();
      INSERT INTO FISA_MEDICALA (ID, REQUEST_ID, DIAGNOSTIC_PROVIZORIU_1, TEMPLATE_COD)
      VALUES (v_fisa_id, v_req_id, lista_diagnostice(v_idx_temp), lista_templates(v_idx_temp));
      IF (DBMS_RANDOM.VALUE(0, 100) < 40) THEN
         DECLARE
            v_ret_id VARCHAR2(36);
            v_rc SYS_REFCURSOR;
         BEGIN
            PKG_RETETA.GENEREAZA_RETETA_AUTO(v_req_id, v_fisa_id, v_ret_id, v_rc);
            CLOSE v_rc; 
         END;
      END IF;

   END LOOP;
   
   COMMIT;
   DBMS_OUTPUT.PUT_LINE('=== POPULARE AUTOMATĂ FINALIZATĂ CU SUCCES! ===');
END;
/
DESCRIBE CONSULTATIE_REQUEST;
