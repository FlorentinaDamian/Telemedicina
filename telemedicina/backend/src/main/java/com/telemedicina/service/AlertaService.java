package com.telemedicina.service;

import com.telemedicina.repository.AbonamentRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;

@Service
public class AlertaService {

    @Autowired
    private AbonamentRepository abonamentRepository;

    @Autowired
    private JavaMailSender mailSender;

    @Scheduled(cron = "0 0 8 * * *")
    public void trimiteAlerteExpirare() {
        List<Map<String, Object>> expirari = abonamentRepository.getAbonamenteExpirare();
        for (Map<String, Object> row : expirari) {
            String email = (String) row.get("EMAIL");
            String pacientNume = (String) row.get("PACIENT_NUME");
            int zileRamase = ((Number) row.get("ZILE_RAMASE")).intValue();
            if (email != null) {
                trimiteEmail(email, pacientNume, zileRamase);
            }
        }
    }

    private void trimiteEmail(String email, String pacientNume, int zileRamase) {
        try {
            SimpleMailMessage msg = new SimpleMailMessage();
            msg.setTo(email);
            msg.setSubject("Abonament Telemedicina - expira in " + zileRamase + " zile");
            msg.setText("Stimate/a " + pacientNume + ",\n\n" +
                    "Abonamentul dumneavoastra expira in " + zileRamase + " zile.\n" +
                    "Va rugam sa il reinnoiti pentru a continua accesul la servicii.\n\n" +
                    "Cu stima,\nEchipa Telemedicina");
            mailSender.send(msg);
        } catch (Exception e) {
            System.err.println("Eroare trimitere email catre " + email + ": " + e.getMessage());
        }
    }
}
