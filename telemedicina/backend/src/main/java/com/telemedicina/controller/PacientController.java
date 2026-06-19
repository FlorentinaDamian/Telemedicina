package com.telemedicina.controller;

import com.telemedicina.dto.CumparaAbonamentRequest;
import com.telemedicina.repository.PacientRepository;
import com.telemedicina.security.JwtUtil;
import com.telemedicina.service.AbonamentService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/pacient")
public class PacientController {

    @Autowired private PacientRepository pacientRepository;
    @Autowired private JwtUtil jwtUtil;
    @Autowired private AbonamentService abonamentService;
    @Autowired private JdbcTemplate jdbcTemplate;

    private String getPacientId(String authHeader) {
        String token = authHeader.replace("Bearer ", "");
        String userId = jwtUtil.extractUserId(token);
        return pacientRepository.getPacientIdByUserId(userId);
    }

    @GetMapping("/profil")
    public ResponseEntity<?> getProfil(@RequestHeader("Authorization") String token) {
        String pacientId = getPacientId(token);
        if (pacientId == null) return ResponseEntity.status(404).body(Map.of("mesaj", "Pacient negasit"));
        return ResponseEntity.ok(pacientRepository.getPacientComplet(pacientId));
    }

    @GetMapping("/istoric")
    public ResponseEntity<?> getIstoric(@RequestHeader("Authorization") String token) {
        String pacientId = getPacientId(token);
        if (pacientId == null) return ResponseEntity.ok(java.util.Collections.emptyList());
        return ResponseEntity.ok(pacientRepository.getIstoricPacient(pacientId));
    }

    @GetMapping("/afectiuni")
    public ResponseEntity<?> getAfectiuni(@RequestHeader("Authorization") String token) {
        String pacientId = getPacientId(token);
        if (pacientId == null) return ResponseEntity.ok(java.util.Collections.emptyList());
        return ResponseEntity.ok(pacientRepository.getAfectiuniCronice(pacientId));
    }

    @PostMapping("/afectiune")
    public ResponseEntity<?> adaugaAfectiune(@RequestHeader("Authorization") String token,
                                              @RequestBody Map<String, String> body) {
        String pacientId = getPacientId(token);
        if (pacientId == null) return ResponseEntity.status(404).body(Map.of("mesaj", "Pacient negasit"));
        String id = UUID.randomUUID().toString().toUpperCase().replace("-", "");
        jdbcTemplate.update(
                "INSERT INTO AFECTIUNE_CRONICA (ID, PACIENT_ID, DENUMIRE, CATEGORIE, OBSERVATII) VALUES (?, ?, ?, ?, ?)",
                id, pacientId, body.get("denumire"), body.get("categorie"), body.get("observatii"));
        return ResponseEntity.ok(Map.of("mesaj", "Afectiune adaugata"));
    }

    @PostMapping("/abonament")
    public ResponseEntity<?> cumpara(@RequestHeader("Authorization") String token,
                                     @Valid @RequestBody CumparaAbonamentRequest req) {
        String pacientId = getPacientId(token);
        if (pacientId == null) return ResponseEntity.status(404).body(Map.of("mesaj", "Pacient negasit"));
        return ResponseEntity.ok(abonamentService.cumpara(pacientId, req.getTip()));
    }

    @GetMapping("/programari")
    public ResponseEntity<?> getProgramari(@RequestHeader("Authorization") String token) {
        String pacientId = getPacientId(token);
        if (pacientId == null) return ResponseEntity.ok(java.util.Collections.emptyList());
        return ResponseEntity.ok(pacientRepository.getProgramariPacient(pacientId));
    }

    @PatchMapping("/programari/{id}/confirma")
    public ResponseEntity<?> confirmaProgramare(@PathVariable String id,
                                                @RequestHeader("Authorization") String token) {
        String pacientId = getPacientId(token);
        if (pacientId == null) return ResponseEntity.status(403).body(Map.of("mesaj", "Acces interzis"));
        int rows = jdbcTemplate.update(
                "UPDATE PROGRAMARE SET STARE='CONFIRMATA' WHERE ID=? AND STARE='IN_ASTEPTARE'", id);
        if (rows == 0)
            return ResponseEntity.badRequest().body(Map.of("mesaj", "Programare negasita sau deja confirmata"));
        return ResponseEntity.ok(Map.of("mesaj", "Programare confirmata"));
    }

    @PatchMapping("/programari/{id}/anuleaza")
    public ResponseEntity<?> anuleazaProgramarePacient(@PathVariable String id,
                                                       @RequestHeader("Authorization") String token) {
        String pacientId = getPacientId(token);
        if (pacientId == null) return ResponseEntity.status(403).body(Map.of("mesaj", "Acces interzis"));
        int rows = jdbcTemplate.update(
                "UPDATE PROGRAMARE SET STARE='ANULATA' WHERE ID=? AND STARE NOT IN ('FINALIZATA','ANULATA')", id);
        if (rows == 0)
            return ResponseEntity.badRequest().body(Map.of("mesaj", "Programare negasita sau nu poate fi anulata"));
        return ResponseEntity.ok(Map.of("mesaj", "Programare anulata"));
    }

    @DeleteMapping("/abonament")
    public ResponseEntity<?> anuleazaAbonament(@RequestHeader("Authorization") String token) {
        String pacientId = getPacientId(token);
        if (pacientId == null) return ResponseEntity.status(404).body(Map.of("mesaj", "Pacient negasit"));
        int rows = jdbcTemplate.update(
                "UPDATE ABONAMENT SET STARE='SUSPENDAT' WHERE PACIENT_ID=? AND STARE='ACTIV' AND ROWNUM=1",
                pacientId);
        if (rows == 0)
            return ResponseEntity.badRequest().body(Map.of("mesaj", "Niciun abonament activ gasit"));
        return ResponseEntity.ok(Map.of("mesaj", "Abonament anulat"));
    }

    @GetMapping("/abonament/status")
    public ResponseEntity<?> getAbonamentStatus(@RequestHeader("Authorization") String token) {
        String pacientId = getPacientId(token);
        if (pacientId == null) return ResponseEntity.status(404).body(Map.of("mesaj", "Pacient negasit"));
        try {
            Map<String, Object> row = jdbcTemplate.queryForMap(
                "SELECT STARE, TIP, TO_CHAR(DATA_EXPIRARE,'YYYY-MM-DD') AS DATA_EXPIRARE " +
                "FROM ABONAMENT WHERE PACIENT_ID=? AND STARE='ACTIV' " +
                "AND DATA_EXPIRARE >= TRUNC(SYSDATE) " +
                "ORDER BY DATA_START DESC FETCH FIRST 1 ROWS ONLY",
                pacientId);
            return ResponseEntity.ok(Map.of(
                "abonamentStare", row.get("STARE"),
                "abonamentTip", row.getOrDefault("TIP", ""),
                "abonamentExpira", row.getOrDefault("DATA_EXPIRARE", "")
            ));
        } catch (Exception e) {
            return ResponseEntity.ok(Map.of("abonamentStare", "INACTIV", "abonamentTip", "", "abonamentExpira", ""));
        }
    }

}