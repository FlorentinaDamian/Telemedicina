package com.telemedicina.service;

import com.telemedicina.dto.MedicamentDTO;
import com.telemedicina.dto.RetetaDTO;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.SqlOutParameter;
import org.springframework.jdbc.core.SqlParameter;
import org.springframework.jdbc.core.simple.SimpleJdbcCall;
import org.springframework.stereotype.Service;

import java.sql.Types;
import java.util.Collections;
import java.util.List;
import java.util.Map;

@Service
public class RetetaService {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    public RetetaDTO genereazaRetetaAuto(String requestId, String fisaId) {
        SimpleJdbcCall call = new SimpleJdbcCall(jdbcTemplate)
                .withCatalogName("PKG_RETETA")
                .withProcedureName("GENEREAZA_RETETA_AUTO")
                .returningResultSet("p_medicamente", (rs, rowNum) -> {
                    MedicamentDTO med = new MedicamentDTO();
                    med.setDenumire(rs.getString("DENUMIRE"));
                    med.setDoza(rs.getString("DOZA"));
                    med.setFrecventa(rs.getString("FRECVENTA"));
                    med.setDurataZile(rs.getInt("DURATA_ZILE"));
                    med.setInstructiuni(rs.getString("INSTRUCTIUNI"));
                    return med;
                })
                .declareParameters(
                        new SqlParameter("p_request_id", Types.VARCHAR),
                        new SqlParameter("p_fisa_id", Types.VARCHAR),
                        new SqlOutParameter("p_reteta_id", Types.VARCHAR)
                );

        Map<String, Object> result = call.execute(
                Map.of("p_request_id", requestId, "p_fisa_id", fisaId));

        RetetaDTO dto = new RetetaDTO();
        dto.setRetetaId((String) result.get("p_reteta_id"));
        dto.setAutoGenerata(true);

        String diag = jdbcTemplate.queryForObject(
                "SELECT DIAGNOSTIC_ASOCIAT FROM RETETA WHERE ID = ?",
                String.class, dto.getRetetaId());
        dto.setDiagnosticAsociat(diag);

        @SuppressWarnings("unchecked")
        List<MedicamentDTO> meds = (List<MedicamentDTO>) result.get("p_medicamente");
        dto.setMedicamente(meds != null ? meds : Collections.emptyList());

        return dto;
    }
}
