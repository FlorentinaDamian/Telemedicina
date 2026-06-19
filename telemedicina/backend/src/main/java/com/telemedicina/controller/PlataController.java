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
@RequestMapping("/plata")
public class PlataController {

    @Autowired private JdbcTemplate jdbcTemplate;
    @Autowired private JwtUtil jwtUtil;
    @Autowired private PacientRepository pacientRepository;

    private String getPacientId(String authHeader) {
        String token = authHeader.replace("Bearer ", "");
        String userId = jwtUtil.extractUserId(token);
        return pacientRepository.getPacientIdByUserId(userId);
    }
    @GetMapping("/pacient")
    public ResponseEntity<?> getPlatiPacient(@RequestHeader("Authorization") String authHeader) {
        String pacientId = getPacientId(authHeader);
        if (pacientId == null)
            return ResponseEntity.status(404).body(Map.of("mesaj", "Pacient negăsit"));

        try {
            List<Map<String, Object>> plati = jdbcTemplate.queryForList(
                "SELECT " +
                "  pl.ID                                    AS \"plataId\", " +
                "  pl.DATA_PLATII                          AS \"dataPlatii\", " +
                "  pl.SUMA                                 AS \"suma\", " +
                "  NVL(pl.METODA, '')                      AS \"metoda\", " +
                "  pl.STARE                                AS \"stare\", " +
                "  ab.TIP                                  AS \"abonamentTip\", " +
                "  ab.DATA_START                           AS \"abonamentStart\", " +
                "  ab.DATA_EXPIRARE                        AS \"abonamentExpirare\" " +
                "FROM PLATA pl " +
                "JOIN ABONAMENT ab ON ab.ID = pl.ABONAMENT_ID " +
                "WHERE ab.PACIENT_ID = ? " +
                "ORDER BY pl.DATA_PLATII DESC",
                pacientId);

            return ResponseEntity.ok(plati);
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("mesaj", "Eroare: " + e.getMessage()));
        }
    }
    @GetMapping("/admin")
    public ResponseEntity<?> getPlatiAdmin() {
        try {
            List<Map<String, Object>> plati = jdbcTemplate.queryForList(
                "SELECT " +
                "  pl.ID                                       AS \"plataId\", " +
                "  pl.DATA_PLATII                             AS \"dataPlatii\", " +
                "  pl.SUMA                                    AS \"suma\", " +
                "  NVL(pl.METODA, '')                         AS \"metoda\", " +
                "  pl.STARE                                   AS \"stare\", " +
                "  ab.TIP                                     AS \"abonamentTip\", " +
                "  p.NUME || ' ' || p.PRENUME                AS \"pacientNume\", " +
                "  NVL(u.EMAIL, '')                           AS \"email\" " +
                "FROM PLATA pl " +
                "JOIN ABONAMENT ab ON ab.ID = pl.ABONAMENT_ID " +
                "JOIN PACIENT p    ON p.ID  = ab.PACIENT_ID " +
                "LEFT JOIN UTILIZATOR u ON u.ID = p.UTILIZATOR_ID " +
                "ORDER BY pl.DATA_PLATII DESC " +
                "FETCH FIRST 300 ROWS ONLY");
            return ResponseEntity.ok(plati);
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("mesaj", "Eroare: " + e.getMessage()));
        }
    }
    @GetMapping("/admin/statistici")
    public ResponseEntity<?> getStatisticiPlati() {
        try {
            Map<String, Object> totalReusit = jdbcTemplate.queryForMap(
                "SELECT " +
                "  NVL(SUM(CASE WHEN STARE='REUSIT' THEN SUMA ELSE 0 END), 0) AS \"totalReusit\", " +
                "  NVL(SUM(CASE WHEN STARE='RAMBURS' THEN SUMA ELSE 0 END), 0) AS \"totalRamburs\", " +
                "  COUNT(*) AS \"totalTranzactii\", " +
                "  COUNT(CASE WHEN STARE='REUSIT' THEN 1 END) AS \"tranzactiiResite\", " +
                "  COUNT(CASE WHEN STARE='ESUAT' THEN 1 END) AS \"tranzactiiEsuate\" " +
                "FROM PLATA");

            List<Map<String, Object>> peAbonament = jdbcTemplate.queryForList(
                "SELECT " +
                "  ab.TIP AS \"tipAbonament\", " +
                "  COUNT(*) AS \"numarPlati\", " +
                "  NVL(SUM(CASE WHEN pl.STARE='REUSIT' THEN pl.SUMA ELSE 0 END), 0) AS \"totalIncasat\" " +
                "FROM PLATA pl " +
                "JOIN ABONAMENT ab ON ab.ID = pl.ABONAMENT_ID " +
                "WHERE pl.STARE = 'REUSIT' " +
                "GROUP BY ab.TIP");

            List<Map<String, Object>> lunar = jdbcTemplate.queryForList(
                "SELECT " +
                "  TO_CHAR(DATA_PLATII, 'YYYY-MM') AS \"luna\", " +
                "  COUNT(*) AS \"numarPlati\", " +
                "  NVL(SUM(SUMA), 0) AS \"total\" " +
                "FROM PLATA " +
                "WHERE STARE = 'REUSIT' " +
                "  AND DATA_PLATII >= ADD_MONTHS(SYSDATE, -12) " +
                "GROUP BY TO_CHAR(DATA_PLATII, 'YYYY-MM') " +
                "ORDER BY 1 DESC");

            return ResponseEntity.ok(Map.of(
                "general", totalReusit,
                "peAbonament", peAbonament,
                "lunar", lunar
            ));
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("mesaj", "Eroare: " + e.getMessage()));
        }
    }
}
