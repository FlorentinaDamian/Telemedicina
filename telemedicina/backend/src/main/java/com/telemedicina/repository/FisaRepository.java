package com.telemedicina.repository;

import oracle.jdbc.OracleTypes;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.SqlOutParameter;
import org.springframework.jdbc.core.SqlParameter;
import org.springframework.jdbc.core.simple.SimpleJdbcCall;
import org.springframework.stereotype.Repository;

import java.sql.Types;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Repository
public class FisaRepository {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    public Map<String, Object> genereazaFisa(String requestId) {
        SimpleJdbcCall call = new SimpleJdbcCall(jdbcTemplate)
                .withCatalogName("PKG_FISA_GENERATOR")
                .withProcedureName("GENEREAZA_FISA")
                .declareParameters(
                        new SqlParameter("p_request_id", Types.VARCHAR),
                        new SqlOutParameter("p_fisa_id", Types.VARCHAR),
                        new SqlOutParameter("p_template_cod", Types.VARCHAR),
                        new SqlOutParameter("p_intrebari_cur", OracleTypes.CURSOR),
                        new SqlOutParameter("p_urgenta", Types.NUMERIC)
                );
        Map<String, Object> params = new HashMap<>();
        params.put("p_request_id", requestId);
        return call.execute(params);
    }

    public Map<String, Object> evalueazaFisa(String fisaId, String raspunsuriJson) {
        SimpleJdbcCall call = new SimpleJdbcCall(jdbcTemplate)
                .withCatalogName("PKG_FISA_GENERATOR")
                .withProcedureName("EVALUEAZA_FISA")
                .declareParameters(
                        new SqlParameter("p_fisa_id", Types.VARCHAR),
                        new SqlParameter("p_raspunsuri_json", Types.CLOB),
                        new SqlOutParameter("p_diagnostic_1", Types.VARCHAR),
                        new SqlOutParameter("p_diagnostic_2", Types.VARCHAR),
                        new SqlOutParameter("p_nivel_complexitate", Types.NUMERIC),
                        new SqlOutParameter("p_redirectionat_urgente", Types.NUMERIC)
                );
        Map<String, Object> params = new HashMap<>();
        params.put("p_fisa_id", fisaId);
        params.put("p_raspunsuri_json", raspunsuriJson);
        return call.execute(params);
    }

    public String creeazaRequest(String pacientId, String s1, String s2, String s3) {
        String id = UUID.randomUUID().toString().toUpperCase().replace("-", "");
        jdbcTemplate.update(
                "INSERT INTO CONSULTATIE_REQUEST (ID, PACIENT_ID, SIMPTOM_1, SIMPTOM_2, SIMPTOM_3, STARE) " +
                "VALUES (?, ?, ?, ?, ?, 'IN_EVALUARE')",
                id, pacientId, s1, s2, s3);
        return id;
    }

    public String getIntrebariJson(String fisaId) {
        return jdbcTemplate.queryForObject(
                "SELECT INTREBARI_JSON FROM FISA_MEDICALA WHERE ID = ?",
                String.class, fisaId);
    }

    public String getRequestId(String fisaId) {
        return jdbcTemplate.queryForObject(
                "SELECT REQUEST_ID FROM FISA_MEDICALA WHERE ID = ?",
                String.class, fisaId);
    }
}
