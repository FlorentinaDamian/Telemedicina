package com.telemedicina.controller;

import com.telemedicina.dto.FinalizeazaRequest;
import com.telemedicina.repository.ProgramareRepository;
import com.telemedicina.security.JwtUtil;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/doctor")
public class DoctorController {

    @Autowired private ProgramareRepository programareRepository;
    @Autowired private JwtUtil jwtUtil;
    @Autowired private JdbcTemplate jdbcTemplate;

    private String getDoctorId(String authHeader) {
        String token = authHeader.replace("Bearer ", "");
        String userId = jwtUtil.extractUserId(token);
        List<String> ids = jdbcTemplate.queryForList(
                "SELECT ID FROM DOCTOR WHERE UTILIZATOR_ID = ?", String.class, userId);
        return ids.isEmpty() ? null : ids.get(0);
    }

    @GetMapping("/agenda")
    public ResponseEntity<?> getAgenda(@RequestHeader("Authorization") String authHeader) {
        String doctorId = getDoctorId(authHeader);
        return ResponseEntity.ok(programareRepository.getAgendaDoctor(doctorId));
    }

    @GetMapping("/consultatie/{programareId}")
    public ResponseEntity<?> getDetalii(@PathVariable String programareId) {
        List<Map<String, Object>> rows = jdbcTemplate.queryForList(
                "SELECT vad.*, cr.SIMPTOM_1, cr.SIMPTOM_2, cr.SIMPTOM_3, " +
                "fm.DIAGNOSTIC_PROVIZORIU_1, fm.DIAGNOSTIC_PROVIZORIU_2, " +
                "fm.INTREBARI_JSON, fm.RASPUNSURI_JSON " +
                "FROM V_AGENDA_DOCTOR vad " +
                "JOIN CONSULTATIE_REQUEST cr ON cr.ID = " +
                "  (SELECT REQUEST_ID FROM PROGRAMARE WHERE ID = ?) " +
                "LEFT JOIN FISA_MEDICALA fm ON fm.REQUEST_ID = cr.ID " +
                "WHERE vad.PROGRAMARE_ID = ?",
                programareId, programareId);
        return ResponseEntity.ok(rows.isEmpty() ? Map.of() : rows.get(0));
    }

    @PostMapping("/consultatie/{programareId}/finalizeaza")
    public ResponseEntity<?> finalizeaza(@PathVariable String programareId,
                                          @Valid @RequestBody FinalizeazaRequest req) {
        String doctorId = jdbcTemplate.queryForObject(
                "SELECT DOCTOR_ID FROM PROGRAMARE WHERE ID = ?", String.class, programareId);

        String consultatieId = UUID.randomUUID().toString().toUpperCase().replace("-", "");
        jdbcTemplate.update(
                "INSERT INTO CONSULTATIE_ONLINE " +
                "(ID, PROGRAMARE_ID, DOCTOR_ID, INCEPUT_LA, SFARSIT_LA, DIAGNOSTIC_CONFIRMAT, OBSERVATII_DOCTOR, DECIZIE) " +
                "VALUES (?, ?, ?, SYSTIMESTAMP, SYSTIMESTAMP, ?, ?, ?)",
                consultatieId, programareId, doctorId,
                req.getDiagnosticConfirmat(), req.getObservatiiDoctor(), req.getDecizia());

        String pacientId = jdbcTemplate.queryForObject(
                "SELECT cr.PACIENT_ID FROM PROGRAMARE pr " +
                "JOIN CONSULTATIE_REQUEST cr ON cr.ID = pr.REQUEST_ID WHERE pr.ID = ?",
                String.class, programareId);

        if ("RETETA".equals(req.getDecizia()) && req.getMedicamente() != null) {
            String retetaId = UUID.randomUUID().toString().toUpperCase().replace("-", "");
            jdbcTemplate.update(
                    "INSERT INTO RETETA (ID, CONSULTATIE_ID, PACIENT_ID, EMISA_LA, DIAGNOSTIC_ASOCIAT, AUTO_GENERATA) " +
                    "VALUES (?, ?, ?, SYSTIMESTAMP, ?, 0)",
                    retetaId, consultatieId, pacientId, req.getDiagnosticConfirmat());

            for (var med : req.getMedicamente()) {
                jdbcTemplate.update(
                        "INSERT INTO MEDICAMENT_RETETA (ID, RETETA_ID, DENUMIRE, DOZA, FRECVENTA, DURATA_ZILE, INSTRUCTIUNI) " +
                        "VALUES (?, ?, ?, ?, ?, ?, ?)",
                        UUID.randomUUID().toString().toUpperCase().replace("-", ""),
                        retetaId, med.getDenumire(), med.getDoza(),
                        med.getFrecventa(), med.getDurataZile(), med.getInstructiuni());
            }
        }

        if (("TRIMITERE".equals(req.getDecizia()) || "SPITAL".equals(req.getDecizia()))
                && req.getTrimiterreDestinatie() != null) {
            jdbcTemplate.update(
                    "INSERT INTO TRIMITERE (ID, CONSULTATIE_ID, PACIENT_ID, TIP, DESTINATIE, MOTIV, EMISA_LA, URGENTA) " +
                    "VALUES (?, ?, ?, ?, ?, ?, SYSTIMESTAMP, ?)",
                    UUID.randomUUID().toString().toUpperCase().replace("-", ""),
                    consultatieId, pacientId,
                    "SPITAL".equals(req.getDecizia()) ? "SPITAL" : "SPECIALIST",
                    req.getTrimiterreDestinatie(), req.getTrimiterreMotiv(),
                    req.getTrimiterreUrgenta() != null ? req.getTrimiterreUrgenta() : "NORMAL");
        }

        return ResponseEntity.ok(Map.of("mesaj", "Consultatie finalizata"));
    }
}
