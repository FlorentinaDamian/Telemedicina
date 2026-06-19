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
@RequestMapping("/pacient/afectiune")
public class AfectiuneController {

    @Autowired private JdbcTemplate jdbcTemplate;
    @Autowired private JwtUtil jwtUtil;
    @Autowired private PacientRepository pacientRepository;

    private String getPacientId(String authHeader) {
        String token = authHeader.replace("Bearer ", "");
        String userId = jwtUtil.extractUserId(token);
        return pacientRepository.getPacientIdByUserId(userId);
    }

    private static final List<String> CATEGORII_VALIDE = List.of(
        "DIABET", "HIPERTENSIUNE", "ALERGIE", "DIGESTIV", "CARDIAC", "RESPIRATOR", "ALT"
    );
    @PutMapping("/{id}")
    public ResponseEntity<?> updateAfectiune(@PathVariable String id,
                                              @RequestHeader("Authorization") String authHeader,
                                              @RequestBody Map<String, String> body) {
        String pacientId = getPacientId(authHeader);
        if (pacientId == null)
            return ResponseEntity.status(404).body(Map.of("mesaj", "Pacient negăsit"));

        String denumire = body.get("denumire");
        String categorie = body.get("categorie");
        String observatii = body.getOrDefault("observatii", "");

        if (denumire == null || denumire.isBlank())
            return ResponseEntity.badRequest().body(Map.of("mesaj", "Denumirea afecțiunii este obligatorie"));

        if (categorie != null && !categorie.isBlank() && !CATEGORII_VALIDE.contains(categorie.toUpperCase()))
            return ResponseEntity.badRequest().body(Map.of(
                "mesaj", "Categorie invalidă. Valori acceptate: " + String.join(", ", CATEGORII_VALIDE)));

        try {
            int exists = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM AFECTIUNE_CRONICA WHERE ID = ? AND PACIENT_ID = ?",
                Integer.class, id, pacientId);
            if (exists == 0)
                return ResponseEntity.status(404).body(Map.of("mesaj", "Afecțiunea nu a fost găsită"));

            jdbcTemplate.update(
                "UPDATE AFECTIUNE_CRONICA SET DENUMIRE = ?, CATEGORIE = ?, OBSERVATII = ? " +
                "WHERE ID = ? AND PACIENT_ID = ?",
                denumire.trim(),
                categorie != null ? categorie.toUpperCase() : null,
                observatii.trim(),
                id, pacientId);

            return ResponseEntity.ok(Map.of("mesaj", "Afecțiune actualizată"));
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("mesaj", "Eroare: " + e.getMessage()));
        }
    }
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteAfectiune(@PathVariable String id,
                                              @RequestHeader("Authorization") String authHeader) {
        String pacientId = getPacientId(authHeader);
        if (pacientId == null)
            return ResponseEntity.status(404).body(Map.of("mesaj", "Pacient negăsit"));

        try {
            int rows = jdbcTemplate.update(
                "DELETE FROM AFECTIUNE_CRONICA WHERE ID = ? AND PACIENT_ID = ?",
                id, pacientId);
            if (rows == 0)
                return ResponseEntity.status(404).body(Map.of("mesaj", "Afecțiunea nu a fost găsită"));

            return ResponseEntity.ok(Map.of("mesaj", "Afecțiune ștearsă"));
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("mesaj", "Eroare: " + e.getMessage()));
        }
    }
}
