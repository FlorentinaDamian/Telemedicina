package com.telemedicina.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/admin/statistici")
public class StatisticiController {

    @Autowired private JdbcTemplate jdbcTemplate;

    @GetMapping
    public ResponseEntity<?> getStatistici() {
        try {
            Map<String, Object> general = jdbcTemplate.queryForMap(
                    "SELECT " +
                            "  (SELECT COUNT(*) FROM PACIENT)                                  AS \"totalPacienti\", " +
                            "  (SELECT COUNT(*) FROM PACIENT WHERE ESTE_COPIL = 1)             AS \"totalCopii\", " +
                            "  (SELECT COUNT(*) FROM DOCTOR WHERE ACTIV = 1)                   AS \"doctoriActivi\", " +
                            "  (SELECT COUNT(*) FROM ABONAMENT WHERE STARE = 'ACTIV')          AS \"abonamenteActive\", " +
                            "  (SELECT COUNT(*) FROM CONSULTATIE_REQUEST)                      AS \"totalRequests\", " +
                            "  (SELECT COUNT(*) FROM CONSULTATIE_ONLINE)                       AS \"consultatiiFinalizate\", " +
                            "  (SELECT COUNT(*) FROM PROGRAMARE WHERE STARE = 'CONFIRMATA')    AS \"programariActive\", " +
                            "  (SELECT COUNT(*) FROM PROGRAMARE WHERE STARE = 'ANULATA')       AS \"programariAnulate\", " +
                            "  (SELECT COUNT(*) FROM RETETA)                                   AS \"totalRetete\", " +
                            "  (SELECT COUNT(*) FROM TRIMITERE)                                AS \"totalTrimiteri\", " +
                            "  (SELECT NVL(SUM(SUMA),0) FROM PLATA WHERE STARE = 'REUSIT')     AS \"venituriTotale\" " +
                            "FROM DUAL");

            List<Map<String, Object>> peStare = jdbcTemplate.queryForList(
                    "SELECT STARE AS \"stare\", COUNT(*) AS \"numar\" " +
                            "FROM CONSULTATIE_REQUEST GROUP BY STARE ORDER BY STARE");

            List<Map<String, Object>> abonamenteTip = jdbcTemplate.queryForList(
                    "SELECT TIP AS \"tip\", STARE AS \"stare\", COUNT(*) AS \"numar\" " +
                            "FROM ABONAMENT GROUP BY TIP, STARE ORDER BY TIP, STARE");

            List<Map<String, Object>> saptamana = jdbcTemplate.queryForList(
                    "SELECT TRUNC(CREAT_LA) AS \"data\", COUNT(*) AS \"consultatiiNoi\" " +
                            "FROM CONSULTATIE_REQUEST " +
                            "WHERE CREAT_LA >= SYSDATE - 7 " +
                            "GROUP BY TRUNC(CREAT_LA) " +
                            "ORDER BY TRUNC(CREAT_LA) DESC");

            // FIX: ROWNUM aplicat pe subquery exterior, fara FETCH FIRST in interior
            List<Map<String, Object>> topDoctori = jdbcTemplate.queryForList(
                    "SELECT \"doctorNume\", \"specialitate\", \"consultatii\" FROM ( " +
                            "  SELECT " +
                            "    d.NUME || ' ' || d.PRENUME  AS \"doctorNume\", " +
                            "    NVL(d.SPECIALITATE, 'N/A')  AS \"specialitate\", " +
                            "    COUNT(co.ID)                AS \"consultatii\" " +
                            "  FROM DOCTOR d " +
                            "  LEFT JOIN CONSULTATIE_ONLINE co ON co.DOCTOR_ID = d.ID " +
                            "  GROUP BY d.ID, d.NUME, d.PRENUME, d.SPECIALITATE " +
                            "  ORDER BY COUNT(co.ID) DESC " +
                            ") WHERE ROWNUM <= 5");

            List<Map<String, Object>> afectiuniFrequent = jdbcTemplate.queryForList(
                    "SELECT \"categorie\", \"numar\" FROM ( " +
                            "  SELECT NVL(CATEGORIE, 'ALT') AS \"categorie\", COUNT(*) AS \"numar\" " +
                            "  FROM AFECTIUNE_CRONICA " +
                            "  GROUP BY CATEGORIE " +
                            "  ORDER BY COUNT(*) DESC " +
                            ") WHERE ROWNUM <= 10");

            return ResponseEntity.ok(Map.of(
                    "general", general,
                    "consultatiiPeStare", peStare,
                    "abonamenteTip", abonamenteTip,
                    "activitateSaptamana", saptamana,
                    "topDoctori", topDoctori,
                    "afectiuniFrecvente", afectiuniFrequent
            ));
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("mesaj", "Eroare statistici: " + e.getMessage()));
        }
    }

    @GetMapping("/programari")
    public ResponseEntity<?> getProgramariInterval(@RequestParam(defaultValue = "30") int zile) {
        if (zile < 1 || zile > 365)
            return ResponseEntity.badRequest().body(Map.of("mesaj", "zile trebuie să fie între 1 și 365"));
        try {
            List<Map<String, Object>> programari = jdbcTemplate.queryForList(
                    "SELECT " +
                            "  pr.ID                              AS \"programareId\", " +
                            "  pr.DATA_ORA_START                  AS \"dataOraStart\", " +
                            "  pr.DATA_ORA_SFARSIT                AS \"dataOraSfarsit\", " +
                            "  pr.DURATA_MINUTE                   AS \"durataMinute\", " +
                            "  pr.STARE                           AS \"stare\", " +
                            "  d.NUME || ' ' || d.PRENUME         AS \"doctorNume\", " +
                            "  d.SPECIALITATE                     AS \"specialitate\", " +
                            "  p.NUME || ' ' || p.PRENUME         AS \"pacientNume\", " +
                            "  cr.SIMPTOM_1                       AS \"simptom1\", " +
                            "  cr.NIVEL_COMPLEXITATE              AS \"nivelComplexitate\" " +
                            "FROM PROGRAMARE pr " +
                            "JOIN DOCTOR d ON d.ID = pr.DOCTOR_ID " +
                            "JOIN CONSULTATIE_REQUEST cr ON cr.ID = pr.REQUEST_ID " +
                            "JOIN PACIENT p ON p.ID = cr.PACIENT_ID " +
                            "WHERE pr.DATA_ORA_START >= SYSDATE - ? " +
                            "ORDER BY pr.DATA_ORA_START DESC",
                    zile);
            return ResponseEntity.ok(programari);
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("mesaj", "Eroare: " + e.getMessage()));
        }
    }
}