package com.telemedicina.controller;

import com.telemedicina.security.JwtUtil;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/doctor/program")
public class ProgramDoctorController {

    @Autowired private JdbcTemplate jdbcTemplate;
    @Autowired private JwtUtil jwtUtil;

    private String getDoctorId(String authHeader) {
        String token = authHeader.replace("Bearer ", "");
        String userId = jwtUtil.extractUserId(token);
        List<String> ids = jdbcTemplate.queryForList(
                "SELECT ID FROM DOCTOR WHERE UTILIZATOR_ID = ?", String.class, userId);
        return ids.isEmpty() ? null : ids.get(0);
    }

    private String newId() {
        return UUID.randomUUID().toString().toUpperCase().replace("-", "");
    }
    @GetMapping
    public ResponseEntity<?> getProgramMeu(@RequestHeader("Authorization") String authHeader) {
        String doctorId = getDoctorId(authHeader);
        if (doctorId == null)
            return ResponseEntity.status(403).body(Map.of("mesaj", "Doctor negăsit"));

        try {
            List<Map<String, Object>> program = jdbcTemplate.queryForList(
                "SELECT " +
                "  ID           AS \"programId\", " +
                "  ZI_SAPTAMANA AS \"ziSaptamana\", " +
                "  ORA_START    AS \"oraStart\", " +
                "  ORA_SFARSIT  AS \"oraSfarsit\", " +
                "  TURA         AS \"tura\" " +
                "FROM PROGRAM_DOCTOR " +
                "WHERE DOCTOR_ID = ? " +
                "ORDER BY ZI_SAPTAMANA, ORA_START",
                doctorId);
            return ResponseEntity.ok(program);
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("mesaj", "Eroare: " + e.getMessage()));
        }
    }
    @PostMapping
    public ResponseEntity<?> adaugaTura(@RequestHeader("Authorization") String authHeader,
                                         @RequestBody Map<String, Object> body) {
        String doctorId = getDoctorId(authHeader);
        if (doctorId == null)
            return ResponseEntity.status(403).body(Map.of("mesaj", "Doctor negăsit"));

        try {
            Object ziObj = body.get("ziSaptamana");
            Object startObj = body.get("oraStart");
            Object sfarsitObj = body.get("oraSfarsit");
            String tura = body.getOrDefault("tura", "ZI").toString();

            if (ziObj == null || startObj == null || sfarsitObj == null)
                return ResponseEntity.badRequest().body(Map.of("mesaj", "Câmpuri obligatorii: ziSaptamana, oraStart, oraSfarsit"));

            int zi = ((Number) ziObj).intValue();
            double oraStart = ((Number) startObj).doubleValue();
            double oraSfarsit = ((Number) sfarsitObj).doubleValue();

            if (zi < 1 || zi > 7)
                return ResponseEntity.badRequest().body(Map.of("mesaj", "ziSaptamana trebuie să fie între 1 (Luni) și 7 (Duminică)"));
            if (oraStart < 0 || oraStart >= 24 || oraSfarsit <= oraStart)
                return ResponseEntity.badRequest().body(Map.of("mesaj", "Ore invalide: oraStart < oraSfarsit, ambele între 0 și 24"));
            if (!tura.equals("ZI") && !tura.equals("NOAPTE"))
                return ResponseEntity.badRequest().body(Map.of("mesaj", "Tura trebuie să fie ZI sau NOAPTE"));
            int suprapuneri = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM PROGRAM_DOCTOR " +
                "WHERE DOCTOR_ID = ? AND ZI_SAPTAMANA = ? " +
                "AND NOT (ORA_SFARSIT <= ? OR ORA_START >= ?)",
                Integer.class, doctorId, zi, oraStart, oraSfarsit);
            if (suprapuneri > 0)
                return ResponseEntity.badRequest().body(Map.of("mesaj", "Există deja o tură care se suprapune în aceeași zi"));

            String id = newId();
            jdbcTemplate.update(
                "INSERT INTO PROGRAM_DOCTOR (ID, DOCTOR_ID, ZI_SAPTAMANA, ORA_START, ORA_SFARSIT, TURA) " +
                "VALUES (?, ?, ?, ?, ?, ?)",
                id, doctorId, zi, oraStart, oraSfarsit, tura);

            return ResponseEntity.ok(Map.of("mesaj", "Tură adăugată", "id", id));
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("mesaj", "Eroare: " + e.getMessage()));
        }
    }
    @PutMapping("/{id}")
    public ResponseEntity<?> updateTura(@PathVariable String id,
                                         @RequestHeader("Authorization") String authHeader,
                                         @RequestBody Map<String, Object> body) {
        String doctorId = getDoctorId(authHeader);
        if (doctorId == null)
            return ResponseEntity.status(403).body(Map.of("mesaj", "Doctor negăsit"));
        try {
            int exists = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM PROGRAM_DOCTOR WHERE ID = ? AND DOCTOR_ID = ?",
                Integer.class, id, doctorId);
            if (exists == 0)
                return ResponseEntity.status(404).body(Map.of("mesaj", "Tura nu a fost găsită"));
            double oraStart = ((Number) body.get("oraStart")).doubleValue();
            double oraSfarsit = ((Number) body.get("oraSfarsit")).doubleValue();
            String tura = body.getOrDefault("tura", "ZI").toString();
            if (oraStart < 0 || oraStart >= 24 || oraSfarsit <= oraStart)
                return ResponseEntity.badRequest().body(Map.of("mesaj", "Ore invalide"));
            jdbcTemplate.update(
                "UPDATE PROGRAM_DOCTOR SET ORA_START=?, ORA_SFARSIT=?, TURA=? WHERE ID=? AND DOCTOR_ID=?",
                oraStart, oraSfarsit, tura, id, doctorId);
            return ResponseEntity.ok(Map.of("mesaj", "Tură actualizată"));
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("mesaj", "Eroare: " + e.getMessage()));
        }
    }
    @DeleteMapping("/{id}")
    public ResponseEntity<?> stergeTura(@PathVariable String id,
                                         @RequestHeader("Authorization") String authHeader) {
        String doctorId = getDoctorId(authHeader);
        if (doctorId == null)
            return ResponseEntity.status(403).body(Map.of("mesaj", "Doctor negăsit"));

        try {
            int rows = jdbcTemplate.update(
                "DELETE FROM PROGRAM_DOCTOR WHERE ID = ? AND DOCTOR_ID = ?", id, doctorId);
            if (rows == 0)
                return ResponseEntity.status(404).body(Map.of("mesaj", "Tura nu a fost găsită"));
            return ResponseEntity.ok(Map.of("mesaj", "Tură ștearsă"));
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("mesaj", "Eroare: " + e.getMessage()));
        }
    }
    @GetMapping("/admin/{doctorId}")
    public ResponseEntity<?> getProgramDoctor(@PathVariable String doctorId) {
        try {
            List<Map<String, Object>> program = jdbcTemplate.queryForList(
                "SELECT ID AS \"programId\", ZI_SAPTAMANA AS \"ziSaptamana\", " +
                "ORA_START AS \"oraStart\", ORA_SFARSIT AS \"oraSfarsit\", TURA AS \"tura\" " +
                "FROM PROGRAM_DOCTOR WHERE DOCTOR_ID = ? ORDER BY ZI_SAPTAMANA, ORA_START",
                doctorId);
            return ResponseEntity.ok(program);
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("mesaj", "Eroare: " + e.getMessage()));
        }
    }
}
