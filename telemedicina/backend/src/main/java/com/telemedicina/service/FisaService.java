package com.telemedicina.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.telemedicina.dto.*;
import com.telemedicina.repository.FisaRepository;
import com.telemedicina.repository.ProgramareRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.sql.Timestamp;
import java.util.*;

@Service
public class FisaService {

    @Autowired
    private FisaRepository fisaRepository;

    @Autowired
    private ProgramareRepository programareRepository;

    @Autowired
    private AbonamentService abonamentService;

    @Autowired
    private RetetaService retetaService;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    public FisaGenerataResponse startConsultatie(String pacientId, String s1, String s2, String s3) {
        abonamentService.verificaAccesSauArunca(pacientId);

        String requestId = fisaRepository.creeazaRequest(pacientId, s1, s2, s3);
        Map<String, Object> result = fisaRepository.genereazaFisa(requestId);

        String fisaId = (String) result.get("p_fisa_id");
        String templateCod = (String) result.get("p_template_cod");
        boolean urgenta = ((Number) result.get("p_urgenta")).intValue() == 1;

        String intrebariJson = fisaRepository.getIntrebariJson(fisaId);
        List<IntrebareDTO> intrebari = parseIntrebari(intrebariJson);

        return new FisaGenerataResponse(requestId, fisaId, templateCod, urgenta, intrebari);
    }

    public EvaluareResponse completeazaSiEvalueaza(String fisaId, String raspunsuriJson) {
        Map<String, Object> eval = fisaRepository.evalueazaFisa(fisaId, raspunsuriJson);

        String diag1 = (String) eval.get("p_diagnostic_1");
        String diag2 = (String) eval.get("p_diagnostic_2");
        int nivel = ((Number) eval.get("p_nivel_complexitate")).intValue();
        boolean urgenta = ((Number) eval.get("p_redirectionat_urgente")).intValue() == 1;

        String requestId = fisaRepository.getRequestId(fisaId);

        if (urgenta) {
            return new EvaluareResponse(diag1, diag2, nivel, true, null, null);
        }

        if (nivel == 1) {
            RetetaDTO reteta = retetaService.genereazaRetetaAuto(requestId, fisaId);
            return new EvaluareResponse(diag1, diag2, nivel, false, reteta, null);
        } else {
            Map<String, Object> prog = programareRepository.gasesteSiCreeazaProgramare(requestId, nivel);
            ProgramareDTO programareDTO = buildProgramareDto(prog);
            return new EvaluareResponse(diag1, diag2, nivel, false, null, programareDTO);
        }
    }

    private ProgramareDTO buildProgramareDto(Map<String, Object> prog) {
        ProgramareDTO dto = new ProgramareDTO();
        dto.setProgramareId((String) prog.get("p_programare_id"));
        Timestamp ts = (Timestamp) prog.get("p_data_ora_start");
        if (ts != null) {
            dto.setDataOraStart(ts.toLocalDateTime());
        }
        if (prog.get("p_durata_minute") != null) {
            dto.setDurataMinute(((Number) prog.get("p_durata_minute")).intValue());
        }
        dto.setStare("CONFIRMATA");

        String doctorId = (String) prog.get("p_doctor_id");
        if (doctorId != null) {
            List<Map<String, Object>> doc = jdbcTemplate.queryForList(
                    "SELECT NUME || ' ' || PRENUME AS DOCTOR_NUME FROM DOCTOR WHERE ID = ?", doctorId);
            if (!doc.isEmpty()) {
                dto.setDoctorNume((String) doc.get(0).get("DOCTOR_NUME"));
            }
        }
        return dto;
    }

    @SuppressWarnings("unchecked")
    private List<IntrebareDTO> parseIntrebari(String json) {
        try {
            List<Map<String, Object>> rawList = objectMapper.readValue(json, new TypeReference<>() {});
            List<IntrebareDTO> result = new ArrayList<>();
            for (Map<String, Object> raw : rawList) {
                IntrebareDTO dto = new IntrebareDTO();
                dto.setId((String) raw.get("id"));
                dto.setTip((String) raw.get("tip"));
                dto.setText((String) raw.get("text"));
                dto.setObligatoriu(raw.get("obligatoriu") != null &&
                        ((Number) raw.get("obligatoriu")).intValue() == 1);
                if (raw.get("optiuni") instanceof List) {
                    dto.setOptiuni((List<String>) raw.get("optiuni"));
                }
                result.add(dto);
            }
            return result;
        } catch (Exception e) {
            return Collections.emptyList();
        }
    }
}
