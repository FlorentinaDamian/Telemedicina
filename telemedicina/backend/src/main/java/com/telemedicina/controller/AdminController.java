package com.telemedicina.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/admin")
public class AdminController {
    @Autowired private JdbcTemplate jdbcTemplate;
    @Autowired private PasswordEncoder passwordEncoder;
    private String newId() {
        return UUID.randomUUID().toString().toUpperCase().replace("-", "");
    }
    @GetMapping("/pacienti")
    public ResponseEntity<?> getPacienti() {
        return ResponseEntity.ok(jdbcTemplate.queryForList(
                "SELECT * FROM V_PACIENT_COMPLET ORDER BY NUME, PRENUME"));
    }

    @PostMapping("/pacienti")
    public ResponseEntity<?> createPacient(@RequestBody Map<String, Object> body) {
        String email = (String) body.get("email");
        int cnt = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM UTILIZATOR WHERE EMAIL = ?", Integer.class, email);
        if (cnt > 0)
            return ResponseEntity.badRequest().body(Map.of("mesaj", "Email deja inregistrat"));

        String utilizatorId = newId();
        jdbcTemplate.update(
                "INSERT INTO UTILIZATOR (ID, EMAIL, PAROLA_HASH, TIP) VALUES (?, ?, ?, 'PACIENT')",
                utilizatorId, email, passwordEncoder.encode((String) body.get("parola")));

        String pacientId = newId();
        jdbcTemplate.update(
                "INSERT INTO PACIENT (ID, UTILIZATOR_ID, NUME, PRENUME, DATA_NASTERE, CNP, TELEFON, ADRESA)" +
                " VALUES (?, ?, ?, ?, TO_DATE(?, 'YYYY-MM-DD'), ?, ?, ?)",
                pacientId, utilizatorId,
                body.get("nume"), body.get("prenume"), body.get("dataNastere"),
                body.get("cnp"), body.get("telefon"), body.get("adresa"));

        return ResponseEntity.ok(Map.of("mesaj", "Pacient creat", "id", pacientId));
    }

    @PutMapping("/pacienti/{id}")
    public ResponseEntity<?> updatePacient(@PathVariable String id,
                                           @RequestBody Map<String, Object> body) {
        jdbcTemplate.update(
                "UPDATE PACIENT SET NUME=?, PRENUME=?, TELEFON=?, ADRESA=? WHERE ID=?",
                body.get("nume"), body.get("prenume"),
                body.get("telefon"), body.get("adresa"), id);

        if (body.get("email") != null) {
            jdbcTemplate.update(
                    "UPDATE UTILIZATOR SET EMAIL=? WHERE ID=" +
                    "(SELECT UTILIZATOR_ID FROM PACIENT WHERE ID=?)",
                    body.get("email"), id);
        }

        String stare = (String) body.get("abonamentStare");
        if (stare != null && !stare.isBlank()) {
            jdbcTemplate.update(
                    "UPDATE ABONAMENT SET STARE=? WHERE PACIENT_ID=? AND ROWNUM=1",
                    stare, id);
        }
        return ResponseEntity.ok(Map.of("mesaj", "Pacient actualizat"));
    }

    @DeleteMapping("/pacienti/{id}")
    public ResponseEntity<?> deletePacient(@PathVariable String id) {
        try {
            List<String> uIds = jdbcTemplate.queryForList(
                    "SELECT UTILIZATOR_ID FROM PACIENT WHERE ID=?", String.class, id);
            List<String> requestIds = jdbcTemplate.queryForList(
                    "SELECT ID FROM CONSULTATIE_REQUEST WHERE PACIENT_ID=?", String.class, id);
            if (!requestIds.isEmpty()) {
                List<String> programareIds = jdbcTemplate.queryForList(
                        "SELECT ID FROM PROGRAMARE WHERE REQUEST_ID IN (" +
                        String.join(",", requestIds.stream().map(r -> "'" + r + "'").toArray(String[]::new)) +
                        ")", String.class);

                if (!programareIds.isEmpty()) {
                    String progIn = String.join(",",
                            programareIds.stream().map(r -> "'" + r + "'").toArray(String[]::new));
                    List<String> consultatieIds = jdbcTemplate.queryForList(
                            "SELECT ID FROM CONSULTATIE_ONLINE WHERE PROGRAMARE_ID IN (" + progIn + ")",
                            String.class);

                    if (!consultatieIds.isEmpty()) {
                        String consIn = String.join(",",
                                consultatieIds.stream().map(r -> "'" + r + "'").toArray(String[]::new));
                        jdbcTemplate.update("DELETE FROM TRIMITERE WHERE CONSULTATIE_ID IN (" + consIn + ")");
                        jdbcTemplate.update("DELETE FROM MEDICAMENT_RETETA WHERE RETETA_ID IN (" +
                                "SELECT ID FROM RETETA WHERE CONSULTATIE_ID IN (" + consIn + "))");
                        jdbcTemplate.update("DELETE FROM RETETA WHERE CONSULTATIE_ID IN (" + consIn + ")");
                        jdbcTemplate.update("DELETE FROM CONSULTATIE_ONLINE WHERE ID IN (" + consIn + ")");
                    }
                    jdbcTemplate.update("DELETE FROM PROGRAMARE WHERE ID IN (" + progIn + ")");
                }
                String reqIn = String.join(",",
                        requestIds.stream().map(r -> "'" + r + "'").toArray(String[]::new));
                jdbcTemplate.update("DELETE FROM FISA_MEDICALA WHERE REQUEST_ID IN (" + reqIn + ")");
                jdbcTemplate.update("DELETE FROM CONSULTATIE_REQUEST WHERE ID IN (" + reqIn + ")");
            }
            jdbcTemplate.update("DELETE FROM ISTORIC_PACIENT WHERE PACIENT_ID=?", id);
            jdbcTemplate.update("DELETE FROM MEDICAMENT_RETETA WHERE RETETA_ID IN " +
                    "(SELECT ID FROM RETETA WHERE PACIENT_ID=?)", id);
            jdbcTemplate.update("DELETE FROM RETETA WHERE PACIENT_ID=?", id);
            jdbcTemplate.update("DELETE FROM TRIMITERE WHERE PACIENT_ID=?", id);
            jdbcTemplate.update("DELETE FROM AFECTIUNE_CRONICA WHERE PACIENT_ID=?", id);
            jdbcTemplate.update("DELETE FROM PLATA WHERE ABONAMENT_ID IN " +
                    "(SELECT ID FROM ABONAMENT WHERE PACIENT_ID=?)", id);
            jdbcTemplate.update("DELETE FROM ABONAMENT WHERE PACIENT_ID=?", id);
            int rows = jdbcTemplate.update("DELETE FROM PACIENT WHERE ID=?", id);
            if (rows == 0)
                return ResponseEntity.status(404).body(Map.of("mesaj", "Pacient negasit"));
            if (!uIds.isEmpty() && uIds.get(0) != null) {
                jdbcTemplate.update("DELETE FROM UTILIZATOR WHERE ID=?", uIds.get(0));
            }

            return ResponseEntity.ok(Map.of("mesaj", "Pacient sters cu succes"));
        } catch (Exception e) {
            return ResponseEntity.status(500).body(
                    Map.of("mesaj", "Eroare la stergere: " + e.getMessage()));
        }
    }
    @GetMapping("/doctori")
    public ResponseEntity<?> getDoctori() {
        return ResponseEntity.ok(jdbcTemplate.queryForList(
                "SELECT d.ID, d.NUME, d.PRENUME, d.SPECIALITATE, d.ACTIV, u.EMAIL " +
                "FROM DOCTOR d JOIN UTILIZATOR u ON u.ID = d.UTILIZATOR_ID " +
                "ORDER BY d.ACTIV DESC, d.NUME, d.PRENUME"));
    }
    @PostMapping("/doctori")
    public ResponseEntity<?> createDoctor(@RequestBody Map<String, Object> body) {
        String email = (String) body.get("email");
        int cnt = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM UTILIZATOR WHERE EMAIL = ?", Integer.class, email);
        if (cnt > 0)
            return ResponseEntity.badRequest().body(Map.of("mesaj", "Email deja inregistrat"));

        String utilizatorId = newId();
        jdbcTemplate.update(
                "INSERT INTO UTILIZATOR (ID, EMAIL, PAROLA_HASH, TIP) VALUES (?, ?, ?, 'DOCTOR')",
                utilizatorId, email, passwordEncoder.encode((String) body.get("parola")));

        String doctorId = newId();
        jdbcTemplate.update(
                "INSERT INTO DOCTOR (ID, UTILIZATOR_ID, NUME, PRENUME, SPECIALITATE, ACTIV)" +
                " VALUES (?, ?, ?, ?, ?, 1)",
                doctorId, utilizatorId,
                body.get("nume"), body.get("prenume"), body.get("specialitate"));

        return ResponseEntity.ok(Map.of("mesaj", "Doctor creat", "id", doctorId));
    }

    @PutMapping("/doctori/{id}")
    public ResponseEntity<?> updateDoctor(@PathVariable String id,
                                          @RequestBody Map<String, Object> body) {
        jdbcTemplate.update(
                "UPDATE DOCTOR SET NUME=?, PRENUME=?, SPECIALITATE=? WHERE ID=?",
                body.get("nume"), body.get("prenume"), body.get("specialitate"), id);
        if (body.get("email") != null) {
            jdbcTemplate.update(
                    "UPDATE UTILIZATOR SET EMAIL=? WHERE ID=" +
                    "(SELECT UTILIZATOR_ID FROM DOCTOR WHERE ID=?)",
                    body.get("email"), id);
        }
        return ResponseEntity.ok(Map.of("mesaj", "Doctor actualizat"));
    }

    @PatchMapping("/doctori/{id}/status")
    public ResponseEntity<?> toggleDoctorStatus(@PathVariable String id,
                                                 @RequestBody Map<String, Object> body) {
        Object activObj = body.get("activ");
        int activ = activObj instanceof Number
                ? ((Number) activObj).intValue()
                : Integer.parseInt(activObj.toString());
        int rows = jdbcTemplate.update("UPDATE DOCTOR SET ACTIV=? WHERE ID=?", activ, id);
        if (rows == 0)
            return ResponseEntity.status(404).body(Map.of("mesaj", "Doctor negasit"));
        return ResponseEntity.ok(Map.of("mesaj", activ == 1 ? "Doctor activat" : "Doctor dezactivat"));
    }

    @DeleteMapping("/doctori/{id}")
    public ResponseEntity<?> deleteDoctor(@PathVariable String id) {
        try {
            List<String> uIds = jdbcTemplate.queryForList(
                    "SELECT UTILIZATOR_ID FROM DOCTOR WHERE ID=?", String.class, id);
            jdbcTemplate.update(
                    "UPDATE PROGRAMARE SET STARE='ANULATA' " +
                    "WHERE DOCTOR_ID=? AND STARE NOT IN ('FINALIZATA','ANULATA') " +
                    "AND DATA_ORA_START > SYSDATE", id);
            jdbcTemplate.update("DELETE FROM PROGRAM_DOCTOR WHERE DOCTOR_ID=?", id);

            int rows = jdbcTemplate.update("DELETE FROM DOCTOR WHERE ID=?", id);
            if (rows == 0)
                return ResponseEntity.status(404).body(Map.of("mesaj", "Doctor negasit"));

            if (!uIds.isEmpty() && uIds.get(0) != null) {
                jdbcTemplate.update("DELETE FROM UTILIZATOR WHERE ID=?", uIds.get(0));
            }
            return ResponseEntity.ok(Map.of("mesaj", "Doctor sters"));
        } catch (Exception e) {
            return ResponseEntity.status(500).body(
                    Map.of("mesaj", "Eroare: " + e.getMessage()));
        }
    }
    @GetMapping("/programari")
    public ResponseEntity<?> getProgramari() {
        return ResponseEntity.ok(jdbcTemplate.queryForList(
                "SELECT pr.ID AS PROGRAMARE_ID, " +
                "  d.NUME || ' ' || d.PRENUME AS DOCTOR_NUME, d.SPECIALITATE, " +
                "  p.NUME || ' ' || p.PRENUME AS PACIENT_NUME, " +
                "  pr.DATA_ORA_START, pr.DATA_ORA_SFARSIT, pr.DURATA_MINUTE, pr.STARE AS PROGRAMARE_STARE, " +
                "  cr.SIMPTOM_1, cr.NIVEL_COMPLEXITATE, " +
                "  pr.DOCTOR_ID, cr.PACIENT_ID " +
                "FROM PROGRAMARE pr " +
                "JOIN DOCTOR d ON d.ID = pr.DOCTOR_ID " +
                "JOIN CONSULTATIE_REQUEST cr ON cr.ID = pr.REQUEST_ID " +
                "JOIN PACIENT p ON p.ID = cr.PACIENT_ID " +
                "WHERE TRUNC(pr.DATA_ORA_START) = TRUNC(SYSDATE) " +
                "ORDER BY pr.DATA_ORA_START"));
    }

    @PostMapping("/programari")
    public ResponseEntity<?> createProgramare(@RequestBody Map<String, Object> body) {
        try {
            String requestId = newId();
            String pacientId = (String) body.get("pacientId");
            String simptom = body.getOrDefault("simptom", "Programare manuala admin").toString();

            jdbcTemplate.update(
                    "INSERT INTO CONSULTATIE_REQUEST (ID, PACIENT_ID, SIMPTOM_1, STARE, NIVEL_COMPLEXITATE)" +
                    " VALUES (?, ?, ?, 'PROGRAMAT', 1)",
                    requestId, pacientId, simptom);
            String programareId = newId();
            String doctorId = (String) body.get("doctorId");
            String dataStart = (String) body.get("dataOraStart"); // format: "YYYY-MM-DD HH24:MI"
            int durata = body.get("durataMinute") instanceof Number
                    ? ((Number) body.get("durataMinute")).intValue() : 30;

            jdbcTemplate.update(
                    "INSERT INTO PROGRAMARE (ID, REQUEST_ID, DOCTOR_ID, DATA_ORA_START, DATA_ORA_SFARSIT, DURATA_MINUTE, STARE)" +
                    " VALUES (?, ?, ?, TO_TIMESTAMP(?, 'YYYY-MM-DD HH24:MI')," +
                    "  TO_TIMESTAMP(?, 'YYYY-MM-DD HH24:MI') + INTERVAL '" + durata + "' MINUTE," +
                    "  ?, 'CONFIRMATA')",
                    programareId, requestId, doctorId, dataStart, dataStart, durata);

            return ResponseEntity.ok(Map.of("mesaj", "Programare creata", "id", programareId));
        } catch (Exception e) {
            return ResponseEntity.status(500).body(
                    Map.of("mesaj", "Eroare la creare programare: " + e.getMessage()));
        }
    }

    @PatchMapping("/programari/{id}/anuleaza")
    public ResponseEntity<?> anuleazaProgramare(@PathVariable String id) {
        int rows = jdbcTemplate.update(
                "UPDATE PROGRAMARE SET STARE='ANULATA' WHERE ID=?", id);
        if (rows == 0)
            return ResponseEntity.status(404).body(Map.of("mesaj", "Programare negasita"));
        return ResponseEntity.ok(Map.of("mesaj", "Programare anulata"));
    }
    @GetMapping("/abonamente-expirare")
    public ResponseEntity<?> getAbonamenteExpirare() {
        try {
            List<Map<String, Object>> result = jdbcTemplate.queryForList(
                    "SELECT * FROM V_ABONAMENTE_EXPIRARE ORDER BY ZILE_RAMASE ASC");
            if (!result.isEmpty()) return ResponseEntity.ok(result);
        } catch (Exception ignored) {}
        try {
            return ResponseEntity.ok(jdbcTemplate.queryForList(
                    "SELECT p.NUME || ' ' || p.PRENUME AS PACIENT_NUME, " +
                    "u.EMAIL, a.TIP, a.DATA_EXPIRARE, " +
                    "ROUND(a.DATA_EXPIRARE - SYSDATE) AS ZILE_RAMASE " +
                    "FROM ABONAMENT a " +
                    "JOIN PACIENT p ON p.ID = a.PACIENT_ID " +
                    "LEFT JOIN UTILIZATOR u ON u.ID = p.UTILIZATOR_ID " +
                    "WHERE a.STARE = 'ACTIV' " +
                    "AND a.DATA_EXPIRARE BETWEEN SYSDATE AND SYSDATE + 7 " +
                    "ORDER BY a.DATA_EXPIRARE ASC"));
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("mesaj", "Eroare: " + e.getMessage()));
        }
    }
}
