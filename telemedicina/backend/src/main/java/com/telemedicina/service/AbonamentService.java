package com.telemedicina.service;

import com.telemedicina.dto.CumparaAbonamentRequest;
import com.telemedicina.repository.AbonamentRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.Map;

@Service
public class AbonamentService {

    @Autowired
    private AbonamentRepository abonamentRepository;

    public void verificaAccesSauArunca(String pacientId) {
        Map<String, Object> result = abonamentRepository.verificaAcces(pacientId);
        int areAcces = ((Number) result.get("p_are_acces")).intValue();
        if (areAcces == 0) {
            throw new RuntimeException((String) result.get("p_motiv"));
        }
    }

    public Map<String, Object> cumpara(String pacientId, String tip) {
        double cost = "LUNAR".equals(tip) ? 49.99 : 399.99;
        Map<String, Object> result = abonamentRepository.creeazaAbonament(pacientId, tip, cost);
        String abonamentId = (String) result.get("p_abonament_id");
        return abonamentRepository.getAbonamentById(abonamentId);
    }
}
