package com.telemedicina.controller;

import com.telemedicina.dto.CompleteazaFisaRequest;
import com.telemedicina.dto.StartConsultatieRequest;
import com.telemedicina.repository.PacientRepository;
import com.telemedicina.security.JwtUtil;
import com.telemedicina.service.FisaService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/consultatie")
public class ConsultatieController {

    @Autowired private FisaService fisaService;
    @Autowired private PacientRepository pacientRepository;
    @Autowired private JwtUtil jwtUtil;

    private String getPacientId(String authHeader) {
        String token = authHeader.replace("Bearer ", "");
        String userId = jwtUtil.extractUserId(token);
        return pacientRepository.getPacientIdByUserId(userId);
    }

    @PostMapping("/start")
    public ResponseEntity<?> start(@RequestHeader("Authorization") String authHeader,
                                   @Valid @RequestBody StartConsultatieRequest req) {
        String pacientId = getPacientId(authHeader);
        try {
            return ResponseEntity.ok(fisaService.startConsultatie(
                    pacientId, req.getSimptom1(), req.getSimptom2(), req.getSimptom3()));
        } catch (RuntimeException e) {
            return ResponseEntity.status(403).body(Map.of("mesaj", e.getMessage()));
        }
    }

    @PostMapping("/completeaza")
    public ResponseEntity<?> completeaza(@Valid @RequestBody CompleteazaFisaRequest req) {
        return ResponseEntity.ok(
                fisaService.completeazaSiEvalueaza(req.getFisaId(), req.getRaspunsuriJson()));
    }

    @GetMapping("/programari")
    public ResponseEntity<?> getProgramari(@RequestHeader("Authorization") String authHeader) {
        String pacientId = getPacientId(authHeader);
        if (pacientId == null) return ResponseEntity.ok(java.util.Collections.emptyList());
        return ResponseEntity.ok(pacientRepository.getProgramariPacient(pacientId));
    }
}
