package com.telemedicina.controller;

import com.telemedicina.dto.LoginRequest;
import com.telemedicina.dto.LoginResponse;
import com.telemedicina.dto.RegisterRequest;
import com.telemedicina.security.CustomUserDetailsService;
import com.telemedicina.security.JwtUtil;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/auth")
public class AuthController {

    @Autowired private AuthenticationManager authManager;
    @Autowired private CustomUserDetailsService userDetailsService;
    @Autowired private JwtUtil jwtUtil;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private JdbcTemplate jdbcTemplate;

    @PostMapping("/login")
    public ResponseEntity<?> login(@Valid @RequestBody LoginRequest req) {
        try {
            authManager.authenticate(
                    new UsernamePasswordAuthenticationToken(req.getEmail(), req.getParola()));
        } catch (BadCredentialsException e) {
            return ResponseEntity.status(401).body(Map.of("mesaj", "Email sau parola incorecte"));
        }

        UserDetails ud = userDetailsService.loadUserByUsername(req.getEmail());
        Map<String, Object> row = jdbcTemplate.queryForMap(
                "SELECT ID, TIP FROM UTILIZATOR WHERE EMAIL = ?", req.getEmail());

        String userId = (String) row.get("ID");
        String tip = (String) row.get("TIP");
        String token = jwtUtil.generateToken(ud, userId, tip);

        return ResponseEntity.ok(new LoginResponse(token, userId, tip, req.getEmail()));
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(@Valid @RequestBody RegisterRequest req) {
        int cnt = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM UTILIZATOR WHERE EMAIL = ?", Integer.class, req.getEmail());
        if (cnt > 0) {
            return ResponseEntity.badRequest().body(Map.of("mesaj", "Email deja inregistrat"));
        }

        String utilizatorId = UUID.randomUUID().toString().toUpperCase().replace("-", "");
        String parolaHash = passwordEncoder.encode(req.getParola());
        String tipUtilizator = req.getTip().toUpperCase();

        jdbcTemplate.update(
                "INSERT INTO UTILIZATOR (ID, EMAIL, PAROLA_HASH, TIP) VALUES (?, ?, ?, ?)",
                utilizatorId, req.getEmail(), parolaHash, tipUtilizator);

        if ("TUTORE".equals(tipUtilizator)) {
            String tutoreId = UUID.randomUUID().toString().toUpperCase().replace("-", "");
            jdbcTemplate.update(
                    "INSERT INTO TUTORE (ID, UTILIZATOR_ID, NUME, PRENUME, TELEFON, RELATIE) VALUES (?, ?, ?, ?, ?, 'PARINTE')",
                    tutoreId, utilizatorId, req.getNume(), req.getPrenume(), req.getTelefon());

            String pacientId = UUID.randomUUID().toString().toUpperCase().replace("-", "");
            jdbcTemplate.update(
                    "INSERT INTO PACIENT (ID, TUTORE_ID, NUME, PRENUME, DATA_NASTERE, CNP, TELEFON) VALUES (?, ?, ?, ?, ?, ?, ?)",
                    pacientId, tutoreId, req.getCopiNume(), req.getCopiPrenume(),
                    req.getCopiDataNastere(), req.getCopiCnp(), req.getTelefon());
        } else {
            String pacientId = UUID.randomUUID().toString().toUpperCase().replace("-", "");
            jdbcTemplate.update(
                    "INSERT INTO PACIENT (ID, UTILIZATOR_ID, NUME, PRENUME, DATA_NASTERE, CNP, TELEFON, ADRESA) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                    pacientId, utilizatorId, req.getNume(), req.getPrenume(),
                    req.getDataNastere(), req.getCnp(), req.getTelefon(), req.getAdresa());
        }

        return ResponseEntity.ok(Map.of("mesaj", "Cont creat cu succes"));
    }
}
