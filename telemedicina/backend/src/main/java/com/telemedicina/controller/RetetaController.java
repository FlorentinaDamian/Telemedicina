package com.telemedicina.controller;

import com.telemedicina.repository.PacientRepository;
import com.telemedicina.security.JwtUtil;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/reteta")
public class RetetaController {

    @Autowired private JdbcTemplate jdbcTemplate;
    @Autowired private JwtUtil jwtUtil;
    @Autowired private PacientRepository pacientRepository;

    private String getPacientId(String authHeader) {
        String token = authHeader.replace("Bearer ", "");
        String userId = jwtUtil.extractUserId(token);
        return pacientRepository.getPacientIdByUserId(userId);
    }

    private String getDoctorId(String authHeader) {
        String token = authHeader.replace("Bearer ", "");
        String userId = jwtUtil.extractUserId(token);
        List<String> ids = jdbcTemplate.queryForList(
                "SELECT ID FROM DOCTOR WHERE UTILIZATOR_ID = ?", String.class, userId);
        return ids.isEmpty() ? null : ids.get(0);
    }

    @GetMapping("/pacient")
    public ResponseEntity<?> getRetetePacient(@RequestHeader("Authorization") String authHeader) {
        String pacientId = getPacientId(authHeader);
        if (pacientId == null)
            return ResponseEntity.status(404).body(Map.of("mesaj", "Pacient negăsit"));
        try {
            List<Map<String, Object>> retete = jdbcTemplate.queryForList(
                    "SELECT " +
                            "  r.ID                                      AS \"retetaId\", " +
                            "  r.EMISA_LA                               AS \"emisaLa\", " +
                            "  NVL(r.DIAGNOSTIC_ASOCIAT, '')            AS \"diagnosticAsociat\", " +
                            "  r.AUTO_GENERATA                          AS \"autoGenerata\", " +
                            "  r.STARE                                  AS \"stare\", " +
                            "  NVL(d.NUME || ' ' || d.PRENUME, 'Auto') AS \"doctorNume\", " +
                            "  NVL(d.SPECIALITATE, '')                  AS \"specialitate\" " +
                            "FROM RETETA r " +
                            "LEFT JOIN CONSULTATIE_ONLINE co ON co.ID = r.CONSULTATIE_ID " +
                            "LEFT JOIN DOCTOR d              ON d.ID  = co.DOCTOR_ID " +
                            "WHERE r.PACIENT_ID = ? " +
                            "ORDER BY r.EMISA_LA DESC",
                    pacientId);
            for (Map<String, Object> reteta : retete) {
                String retetaId = (String) reteta.get("retetaId");
                List<Map<String, Object>> med = jdbcTemplate.queryForList(
                        "SELECT ID AS \"medicamentId\", DENUMIRE AS \"denumire\", " +
                                "NVL(DOZA,'') AS \"doza\", NVL(FRECVENTA,'') AS \"frecventa\", " +
                                "NVL(DURATA_ZILE,0) AS \"durataZile\", NVL(INSTRUCTIUNI,'') AS \"instructiuni\" " +
                                "FROM MEDICAMENT_RETETA WHERE RETETA_ID = ? ORDER BY DENUMIRE", retetaId);
                reteta.put("medicamente", med);
            }
            return ResponseEntity.ok(retete);
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("mesaj", "Eroare: " + e.getMessage()));
        }
    }

    @GetMapping("/pacient/{retetaId}")
    public ResponseEntity<?> getRetetaById(@PathVariable String retetaId,
                                           @RequestHeader("Authorization") String authHeader) {
        String pacientId = getPacientId(authHeader);
        if (pacientId == null)
            return ResponseEntity.status(404).body(Map.of("mesaj", "Pacient negăsit"));
        try {
            List<Map<String, Object>> retete = jdbcTemplate.queryForList(
                    "SELECT r.ID AS \"retetaId\", r.EMISA_LA AS \"emisaLa\", " +
                            "NVL(r.DIAGNOSTIC_ASOCIAT,'') AS \"diagnosticAsociat\", " +
                            "r.AUTO_GENERATA AS \"autoGenerata\", r.STARE AS \"stare\", " +
                            "NVL(d.NUME||' '||d.PRENUME,'Auto') AS \"doctorNume\", " +
                            "NVL(d.SPECIALITATE,'') AS \"specialitate\", " +
                            "NVL(co.OBSERVATII_DOCTOR,'') AS \"observatiiDoctor\" " +
                            "FROM RETETA r " +
                            "LEFT JOIN CONSULTATIE_ONLINE co ON co.ID = r.CONSULTATIE_ID " +
                            "LEFT JOIN DOCTOR d ON d.ID = co.DOCTOR_ID " +
                            "WHERE r.ID = ? AND r.PACIENT_ID = ?", retetaId, pacientId);
            if (retete.isEmpty())
                return ResponseEntity.status(404).body(Map.of("mesaj", "Rețeta nu a fost găsită"));
            Map<String, Object> reteta = retete.get(0);
            List<Map<String, Object>> med = jdbcTemplate.queryForList(
                    "SELECT ID AS \"medicamentId\", DENUMIRE AS \"denumire\", " +
                            "NVL(DOZA,'') AS \"doza\", NVL(FRECVENTA,'') AS \"frecventa\", " +
                            "NVL(DURATA_ZILE,0) AS \"durataZile\", NVL(INSTRUCTIUNI,'') AS \"instructiuni\" " +
                            "FROM MEDICAMENT_RETETA WHERE RETETA_ID = ? ORDER BY DENUMIRE", retetaId);
            reteta.put("medicamente", med);
            return ResponseEntity.ok(reteta);
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("mesaj", "Eroare: " + e.getMessage()));
        }
    }

    // FIX: FETCH FIRST inlocuit cu ROWNUM in subquery
    @GetMapping("/doctor")
    public ResponseEntity<?> getReteteleDoctor(@RequestHeader("Authorization") String authHeader) {
        String doctorId = getDoctorId(authHeader);
        if (doctorId == null)
            return ResponseEntity.status(403).body(Map.of("mesaj", "Doctor negăsit"));
        try {
            List<Map<String, Object>> retete = jdbcTemplate.queryForList(
                    "SELECT * FROM ( " +
                            "  SELECT " +
                            "    r.ID                                          AS \"retetaId\", " +
                            "    r.EMISA_LA                                   AS \"emisaLa\", " +
                            "    NVL(r.DIAGNOSTIC_ASOCIAT, '')                AS \"diagnosticAsociat\", " +
                            "    r.AUTO_GENERATA                              AS \"autoGenerata\", " +
                            "    r.STARE                                      AS \"stare\", " +
                            "    p.NUME || ' ' || p.PRENUME                  AS \"pacientNume\", " +
                            "    p.VARSTA                                     AS \"varsta\" " +
                            "  FROM RETETA r " +
                            "  JOIN PACIENT p             ON p.ID  = r.PACIENT_ID " +
                            "  JOIN CONSULTATIE_ONLINE co ON co.ID = r.CONSULTATIE_ID " +
                            "  WHERE co.DOCTOR_ID = ? " +
                            "  ORDER BY r.EMISA_LA DESC " +
                            ") WHERE ROWNUM <= 100",
                    doctorId);
            for (Map<String, Object> reteta : retete) {
                String retetaId = (String) reteta.get("retetaId");
                List<Map<String, Object>> med = jdbcTemplate.queryForList(
                        "SELECT DENUMIRE AS \"denumire\", NVL(DOZA,'') AS \"doza\", " +
                                "NVL(FRECVENTA,'') AS \"frecventa\", NVL(DURATA_ZILE,0) AS \"durataZile\" " +
                                "FROM MEDICAMENT_RETETA WHERE RETETA_ID = ? ORDER BY DENUMIRE", retetaId);
                reteta.put("medicamente", med);
            }
            return ResponseEntity.ok(retete);
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("mesaj", "Eroare: " + e.getMessage()));
        }
    }

    @GetMapping("/admin")
    public ResponseEntity<?> getReteteleAdmin() {
        try {
            List<Map<String, Object>> retete = jdbcTemplate.queryForList(
                    "SELECT * FROM ( " +
                            "  SELECT " +
                            "    r.ID                                          AS \"retetaId\", " +
                            "    r.EMISA_LA                                   AS \"emisaLa\", " +
                            "    NVL(r.DIAGNOSTIC_ASOCIAT, '')                AS \"diagnosticAsociat\", " +
                            "    r.AUTO_GENERATA                              AS \"autoGenerata\", " +
                            "    r.STARE                                      AS \"stare\", " +
                            "    p.NUME || ' ' || p.PRENUME                  AS \"pacientNume\", " +
                            "    NVL(d.NUME || ' ' || d.PRENUME, 'Auto')     AS \"doctorNume\" " +
                            "  FROM RETETA r " +
                            "  JOIN PACIENT p                  ON p.ID  = r.PACIENT_ID " +
                            "  LEFT JOIN CONSULTATIE_ONLINE co ON co.ID = r.CONSULTATIE_ID " +
                            "  LEFT JOIN DOCTOR d              ON d.ID  = co.DOCTOR_ID " +
                            "  ORDER BY r.EMISA_LA DESC " +
                            ") WHERE ROWNUM <= 200");
            return ResponseEntity.ok(retete);
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("mesaj", "Eroare: " + e.getMessage()));
        }
    }
}