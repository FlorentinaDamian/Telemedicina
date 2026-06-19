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
@RequestMapping("/consultatie-online")
public class ConsultatiiOnlineController {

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
    @GetMapping("/doctor")
    public ResponseEntity<?> getConsultatiiDoctor(@RequestHeader("Authorization") String authHeader) {
        String doctorId = getDoctorId(authHeader);
        if (doctorId == null)
            return ResponseEntity.status(403).body(Map.of("mesaj", "Doctor negăsit"));
        try {
            List<Map<String, Object>> consultatii = jdbcTemplate.queryForList(
                    "SELECT * FROM ( " +
                            "  SELECT " +
                            "    co.ID                                      AS \"consultatieId\", " +
                            "    co.INCEPUT_LA                             AS \"inceputLa\", " +
                            "    co.SFARSIT_LA                             AS \"sfarsitLa\", " +
                            "    NVL(co.DIAGNOSTIC_CONFIRMAT, '')          AS \"diagnosticConfirmat\", " +
                            "    NVL(co.DECIZIE, '')                       AS \"decizie\", " +
                            "    NVL(co.OBSERVATII_DOCTOR, '')             AS \"observatiiDoctor\", " +
                            "    p.NUME || ' ' || p.PRENUME                AS \"pacientNume\", " +
                            "    p.VARSTA                                  AS \"varsta\", " +
                            "    p.ESTE_COPIL                              AS \"esteCopil\", " +
                            "    cr.SIMPTOM_1                              AS \"simptom1\", " +
                            "    NVL(cr.SIMPTOM_2, '')                    AS \"simptom2\", " +
                            "    NVL(cr.SIMPTOM_3, '')                    AS \"simptom3\", " +
                            "    cr.NIVEL_COMPLEXITATE                     AS \"nivelComplexitate\", " +
                            "    NVL(fm.DIAGNOSTIC_PROVIZORIU_1, '')      AS \"diagnosticProvizoriu1\" " +
                            "  FROM CONSULTATIE_ONLINE co " +
                            "  JOIN PROGRAMARE pr ON pr.ID = co.PROGRAMARE_ID " +
                            "  JOIN CONSULTATIE_REQUEST cr ON cr.ID = pr.REQUEST_ID " +
                            "  JOIN PACIENT p ON p.ID = cr.PACIENT_ID " +
                            "  LEFT JOIN FISA_MEDICALA fm ON fm.REQUEST_ID = cr.ID " +
                            "  WHERE co.DOCTOR_ID = ? " +
                            "  ORDER BY co.INCEPUT_LA DESC " +
                            ") WHERE ROWNUM <= 100",
                    doctorId);
            return ResponseEntity.ok(consultatii);
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("mesaj", "Eroare: " + e.getMessage()));
        }
    }

    @GetMapping("/doctor/{consultatieId}")
    public ResponseEntity<?> getDetaliiConsultatie(@PathVariable String consultatieId,
                                                   @RequestHeader("Authorization") String authHeader) {
        String doctorId = getDoctorId(authHeader);
        if (doctorId == null)
            return ResponseEntity.status(403).body(Map.of("mesaj", "Doctor negăsit"));
        try {
            List<Map<String, Object>> rows = jdbcTemplate.queryForList(
                    "SELECT co.ID, co.INCEPUT_LA, co.SFARSIT_LA, " +
                            "NVL(co.DIAGNOSTIC_CONFIRMAT,'') AS \"diagnosticConfirmat\", " +
                            "NVL(co.DECIZIE,'') AS \"decizie\", " +
                            "NVL(co.OBSERVATII_DOCTOR,'') AS \"observatiiDoctor\", " +
                            "p.NUME || ' ' || p.PRENUME AS \"pacientNume\", " +
                            "p.VARSTA, cr.SIMPTOM_1, cr.SIMPTOM_2, cr.SIMPTOM_3 " +
                            "FROM CONSULTATIE_ONLINE co " +
                            "JOIN PROGRAMARE pr ON pr.ID = co.PROGRAMARE_ID " +
                            "JOIN CONSULTATIE_REQUEST cr ON cr.ID = pr.REQUEST_ID " +
                            "JOIN PACIENT p ON p.ID = cr.PACIENT_ID " +
                            "WHERE co.ID = ? AND co.DOCTOR_ID = ?",
                    consultatieId, doctorId);
            if (rows.isEmpty())
                return ResponseEntity.status(404).body(Map.of("mesaj", "Consultație negăsită"));
            Map<String, Object> consultatie = rows.get(0);
            List<Map<String, Object>> retete = jdbcTemplate.queryForList(
                    "SELECT r.ID AS \"retetaId\", r.DIAGNOSTIC_ASOCIAT, r.AUTO_GENERATA, r.STARE FROM RETETA r " +
                            "WHERE r.CONSULTATIE_ID = ?", consultatieId);
            if (!retete.isEmpty()) {
                Map<String, Object> reteta = retete.get(0);
                List<Map<String, Object>> med = jdbcTemplate.queryForList(
                        "SELECT DENUMIRE, NVL(DOZA,'') AS DOZA, NVL(FRECVENTA,'') AS FRECVENTA, " +
                                "NVL(DURATA_ZILE,0) AS DURATA_ZILE FROM MEDICAMENT_RETETA WHERE RETETA_ID = ?",
                        reteta.get("retetaId"));
                reteta.put("medicamente", med);
                consultatie.put("reteta", reteta);
            }
            List<Map<String, Object>> trimiteri = jdbcTemplate.queryForList(
                    "SELECT TIP, NVL(DESTINATIE,'') AS DESTINATIE, NVL(MOTIV,'') AS MOTIV, URGENTA " +
                            "FROM TRIMITERE WHERE CONSULTATIE_ID = ?", consultatieId);
            if (!trimiteri.isEmpty()) consultatie.put("trimitere", trimiteri.get(0));
            return ResponseEntity.ok(consultatie);
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("mesaj", "Eroare: " + e.getMessage()));
        }
    }

    @GetMapping("/pacient")
    public ResponseEntity<?> getConsultatiiPacient(@RequestHeader("Authorization") String authHeader) {
        String pacientId = getPacientId(authHeader);
        if (pacientId == null)
            return ResponseEntity.status(404).body(Map.of("mesaj", "Pacient negăsit"));
        try {
            List<Map<String, Object>> consultatii = jdbcTemplate.queryForList(
                    "SELECT * FROM ( " +
                            "  SELECT " +
                            "    co.ID                                      AS \"consultatieId\", " +
                            "    co.INCEPUT_LA                             AS \"inceputLa\", " +
                            "    NVL(co.DIAGNOSTIC_CONFIRMAT, '')          AS \"diagnosticConfirmat\", " +
                            "    NVL(co.DECIZIE, '')                       AS \"decizie\", " +
                            "    NVL(co.OBSERVATII_DOCTOR, '')             AS \"observatiiDoctor\", " +
                            "    d.NUME || ' ' || d.PRENUME                AS \"doctorNume\", " +
                            "    NVL(d.SPECIALITATE, '')                   AS \"specialitate\", " +
                            "    cr.SIMPTOM_1                              AS \"simptom1\" " +
                            "  FROM CONSULTATIE_ONLINE co " +
                            "  JOIN PROGRAMARE pr ON pr.ID = co.PROGRAMARE_ID " +
                            "  JOIN CONSULTATIE_REQUEST cr ON cr.ID = pr.REQUEST_ID " +
                            "  JOIN DOCTOR d ON d.ID = co.DOCTOR_ID " +
                            "  WHERE cr.PACIENT_ID = ? " +
                            "  ORDER BY co.INCEPUT_LA DESC " +
                            ") WHERE ROWNUM <= 50",
                    pacientId);
            return ResponseEntity.ok(consultatii);
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("mesaj", "Eroare: " + e.getMessage()));
        }
    }

    @GetMapping("/fisa/{requestId}")
    public ResponseEntity<?> getFisa(@PathVariable String requestId,
                                     @RequestHeader("Authorization") String authHeader) {
        String pacientId = getPacientId(authHeader);
        if (pacientId == null)
            return ResponseEntity.status(404).body(Map.of("mesaj", "Pacient negăsit"));
        try {
            int belongs = jdbcTemplate.queryForObject(
                    "SELECT COUNT(*) FROM CONSULTATIE_REQUEST WHERE ID = ? AND PACIENT_ID = ?",
                    Integer.class, requestId, pacientId);
            if (belongs == 0)
                return ResponseEntity.status(403).body(Map.of("mesaj", "Acces interzis"));
            List<Map<String, Object>> rows = jdbcTemplate.queryForList(
                    "SELECT " +
                            "  fm.ID AS \"fisaId\", fm.TEMPLATE_COD AS \"templateCod\", " +
                            "  fm.GENERATA_LA AS \"generataLa\", fm.COMPLETATA_LA AS \"completataLa\", " +
                            "  fm.INTREBARI_JSON AS \"intrebariJson\", fm.RASPUNSURI_JSON AS \"raspunsuriJson\", " +
                            "  NVL(fm.DIAGNOSTIC_PROVIZORIU_1,'') AS \"diagnosticProvizoriu1\", " +
                            "  NVL(fm.DIAGNOSTIC_PROVIZORIU_2,'') AS \"diagnosticProvizoriu2\", " +
                            "  fm.NIVEL_PRIORITATE AS \"nivelPrioritate\", " +
                            "  fm.REDIRECTIONAT_URGENTE AS \"redirectionatUrgente\" " +
                            "FROM FISA_MEDICALA fm WHERE fm.REQUEST_ID = ?", requestId);
            if (rows.isEmpty())
                return ResponseEntity.status(404).body(Map.of("mesaj", "Fișa nu a fost găsită"));
            return ResponseEntity.ok(rows.get(0));
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("mesaj", "Eroare: " + e.getMessage()));
        }
    }

    @GetMapping("/admin")
    public ResponseEntity<?> getConsultatiiAdmin() {
        try {
            List<Map<String, Object>> consultatii = jdbcTemplate.queryForList(
                    "SELECT * FROM ( " +
                            "  SELECT " +
                            "    co.ID                                      AS \"consultatieId\", " +
                            "    co.INCEPUT_LA                             AS \"inceputLa\", " +
                            "    NVL(co.DIAGNOSTIC_CONFIRMAT, '')          AS \"diagnosticConfirmat\", " +
                            "    NVL(co.DECIZIE, '')                       AS \"decizie\", " +
                            "    d.NUME || ' ' || d.PRENUME                AS \"doctorNume\", " +
                            "    p.NUME || ' ' || p.PRENUME                AS \"pacientNume\" " +
                            "  FROM CONSULTATIE_ONLINE co " +
                            "  JOIN PROGRAMARE pr ON pr.ID = co.PROGRAMARE_ID " +
                            "  JOIN CONSULTATIE_REQUEST cr ON cr.ID = pr.REQUEST_ID " +
                            "  JOIN DOCTOR d ON d.ID = co.DOCTOR_ID " +
                            "  JOIN PACIENT p ON p.ID = cr.PACIENT_ID " +
                            "  ORDER BY co.INCEPUT_LA DESC " +
                            ") WHERE ROWNUM <= 200");
            return ResponseEntity.ok(consultatii);
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("mesaj", "Eroare: " + e.getMessage()));
        }
    }
}