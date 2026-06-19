package com.telemedicina.repository;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.SqlOutParameter;
import org.springframework.jdbc.core.SqlParameter;
import org.springframework.jdbc.core.simple.SimpleJdbcCall;
import org.springframework.stereotype.Repository;

import java.sql.Types;
import java.util.List;
import java.util.Map;

@Repository
public class AbonamentRepository {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    public Map<String, Object> verificaAcces(String pacientId) {
        SimpleJdbcCall call = new SimpleJdbcCall(jdbcTemplate)
                .withCatalogName("PKG_ABONAMENT")
                .withProcedureName("VERIFICA_ACCES")
                .declareParameters(
                        new SqlParameter("p_pacient_id", Types.VARCHAR),
                        new SqlOutParameter("p_are_acces", Types.NUMERIC),
                        new SqlOutParameter("p_motiv", Types.VARCHAR)
                );
        return call.execute(Map.of("p_pacient_id", pacientId));
    }

    public Map<String, Object> creeazaAbonament(String pacientId, String tip, double cost) {
        SimpleJdbcCall call = new SimpleJdbcCall(jdbcTemplate)
                .withCatalogName("PKG_ABONAMENT")
                .withProcedureName("CREEAZA_ABONAMENT")
                .declareParameters(
                        new SqlParameter("p_pacient_id", Types.VARCHAR),
                        new SqlParameter("p_tip", Types.VARCHAR),
                        new SqlParameter("p_cost", Types.NUMERIC),
                        new SqlOutParameter("p_abonament_id", Types.VARCHAR)
                );
        return call.execute(Map.of(
                "p_pacient_id", pacientId,
                "p_tip", tip,
                "p_cost", cost));
    }

    public List<Map<String, Object>> getAbonamenteExpirare() {
        return jdbcTemplate.queryForList("SELECT * FROM V_ABONAMENTE_EXPIRARE");
    }

    public Map<String, Object> getAbonamentById(String abonamentId) {
        return jdbcTemplate.queryForMap(
                "SELECT * FROM ABONAMENT WHERE ID = ?", abonamentId);
    }
}
