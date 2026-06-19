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
@RequestMapping("/trimitere")
public class TrimitereController {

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
    public ResponseEntity<?> getTrimiteriPacient(@RequestHeader("Authorization") String authHeader) {
        String pacientId = getPacientId(authHeader);
        if (pacientId == null)
            return ResponseEntity.status(404).body(Map.of("mesaj", "Pacient negăsit"));
        try {
            List<Map<String, Object>> trimiteri = jdbcTemplate.queryForList(
                    "SELECT " +
                            "  tr.ID                                       AS \"trimitereId\", " +
                            "  tr.TIP                                      AS \"tip\", " +
                            "  NVL(tr.DESTINATIE, '')                     AS \"destinatie\", " +
                            "  NVL(tr.MOTIV, '')                          AS \"motiv\", " +
                            "  tr.EMISA_LA                                AS \"emisaLa\", " +
                            "  tr.URGENTA                                 AS \"urgenta\", " +
                            "  NVL(d.NUME || ' ' || d.PRENUME, 'N/A')   AS \"doctorNume\", " +
                            "  NVL(d.SPECIALITATE, '')                    AS \"specialitate\" " +
                            "FROM TRIMITERE tr " +
                            "LEFT JOIN CONSULTATIE_ONLINE co ON co.ID = tr.CONSULTATIE_ID " +
                            "LEFT JOIN DOCTOR d              ON d.ID  = co.DOCTOR_ID " +
                            "WHERE tr.PACIENT_ID = ? " +
                            "ORDER BY tr.EMISA_LA DESC",
                    pacientId);
            return ResponseEntity.ok(trimiteri);
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("mesaj", "Eroare: " + e.getMessage()));
        }
    }

    // FIX: FETCH FIRST inlocuit cu ROWNUM in subquery
    @GetMapping("/doctor")
    public ResponseEntity<?> getTrimiteriDoctor(@RequestHeader("Authorization") String authHeader) {
        String doctorId = getDoctorId(authHeader);
        if (doctorId == null)
            return ResponseEntity.status(403).body(Map.of("mesaj", "Doctor negăsit"));
        try {
            List<Map<String, Object>> trimiteri = jdbcTemplate.queryForList(
                    "SELECT * FROM ( " +
                            "  SELECT " +
                            "    tr.ID                                      AS \"trimitereId\", " +
                            "    tr.TIP                                     AS \"tip\", " +
                            "    NVL(tr.DESTINATIE, '')                    AS \"destinatie\", " +
                            "    NVL(tr.MOTIV, '')                         AS \"motiv\", " +
                            "    tr.EMISA_LA                               AS \"emisaLa\", " +
                            "    tr.URGENTA                                AS \"urgenta\", " +
                            "    p.NUME || ' ' || p.PRENUME               AS \"pacientNume\", " +
                            "    p.VARSTA                                  AS \"varsta\" " +
                            "  FROM TRIMITERE tr " +
                            "  JOIN CONSULTATIE_ONLINE co ON co.ID = tr.CONSULTATIE_ID " +
                            "  JOIN PACIENT p             ON p.ID  = tr.PACIENT_ID " +
                            "  WHERE co.DOCTOR_ID = ? " +
                            "  ORDER BY tr.EMISA_LA DESC " +
                            ") WHERE ROWNUM <= 100",
                    doctorId);
            return ResponseEntity.ok(trimiteri);
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("mesaj", "Eroare: " + e.getMessage()));
        }
    }

    @GetMapping("/admin")
    public ResponseEntity<?> getTrimiteriAdmin() {
        try {
            List<Map<String, Object>> trimiteri = jdbcTemplate.queryForList(
                    "SELECT * FROM ( " +
                            "  SELECT " +
                            "    tr.ID                                          AS \"trimitereId\", " +
                            "    tr.TIP                                         AS \"tip\", " +
                            "    NVL(tr.DESTINATIE, '')                        AS \"destinatie\", " +
                            "    NVL(tr.MOTIV, '')                             AS \"motiv\", " +
                            "    tr.EMISA_LA                                   AS \"emisaLa\", " +
                            "    tr.URGENTA                                    AS \"urgenta\", " +
                            "    p.NUME || ' ' || p.PRENUME                   AS \"pacientNume\", " +
                            "    NVL(d.NUME || ' ' || d.PRENUME, 'N/A')      AS \"doctorNume\" " +
                            "  FROM TRIMITERE tr " +
                            "  JOIN PACIENT p              ON p.ID  = tr.PACIENT_ID " +
                            "  LEFT JOIN CONSULTATIE_ONLINE co ON co.ID = tr.CONSULTATIE_ID " +
                            "  LEFT JOIN DOCTOR d          ON d.ID  = co.DOCTOR_ID " +
                            "  ORDER BY tr.EMISA_LA DESC " +
                            ") WHERE ROWNUM <= 200");
            return ResponseEntity.ok(trimiteri);
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("mesaj", "Eroare: " + e.getMessage()));
        }
    }
}