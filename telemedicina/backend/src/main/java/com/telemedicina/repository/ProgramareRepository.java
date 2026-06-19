package com.telemedicina.repository;

import oracle.jdbc.OracleTypes;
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
public class ProgramareRepository {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    public Map<String, Object> gasesteSiCreeazaProgramare(String requestId, int nivel) {
        SimpleJdbcCall call = new SimpleJdbcCall(jdbcTemplate)
                .withCatalogName("PKG_SCHEDULER")
                .withProcedureName("GASESTE_SI_CREEAZA_PROGRAMARE")
                .declareParameters(
                        new SqlParameter("p_request_id", Types.VARCHAR),
                        new SqlParameter("p_nivel_complexitate", Types.NUMERIC),
                        new SqlOutParameter("p_programare_id", Types.VARCHAR),
                        new SqlOutParameter("p_doctor_id", Types.VARCHAR),
                        new SqlOutParameter("p_data_ora_start", Types.TIMESTAMP),
                        new SqlOutParameter("p_durata_minute", Types.NUMERIC),
                        new SqlOutParameter("p_mesaj", Types.VARCHAR)
                );
        return call.execute(Map.of(
                "p_request_id", requestId,
                "p_nivel_complexitate", nivel));
    }

    public List<Map<String, Object>> getAgendaDoctor(String doctorId) {
        return jdbcTemplate.queryForList(
            "SELECT " +
            "  PROGRAMARE_ID              AS \"programareId\", " +
            "  DOCTOR_ID                  AS \"doctorId\", " +
            "  DOCTOR_NUME                AS \"doctorNume\", " +
            "  DATA_ORA_START             AS \"dataOraStart\", " +
            "  DATA_ORA_SFARSIT           AS \"dataOraSfarsit\", " +
            "  DURATA_MINUTE              AS \"durataMinute\", " +
            "  PROGRAMARE_STARE           AS \"stare\", " +
            "  PACIENT_NUME               AS \"pacientNume\", " +
            "  VARSTA                     AS \"varsta\", " +
            "  ESTE_COPIL                 AS \"esteCopil\", " +
            "  SIMPTOM_1                  AS \"simptom1\", " +
            "  SIMPTOM_2                  AS \"simptom2\", " +
            "  SIMPTOM_3                  AS \"simptom3\", " +
            "  NIVEL_COMPLEXITATE         AS \"nivelComplexitate\", " +
            "  DIAGNOSTIC_PROVIZORIU_1    AS \"diagnosticProvizoriu1\", " +
            "  DIAGNOSTIC_PROVIZORIU_2    AS \"diagnosticProvizoriu2\" " +
            "FROM V_AGENDA_DOCTOR " +
            "WHERE DOCTOR_ID = ? AND TRUNC(DATA_ORA_START) = TRUNC(SYSDATE) " +
            "ORDER BY DATA_ORA_START",
            doctorId);
    }
}
