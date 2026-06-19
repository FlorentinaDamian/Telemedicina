package com.telemedicina.repository;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Map;

@Repository
public class PacientRepository {

    @Autowired
    private JdbcTemplate jdbcTemplate;
    public Map<String, Object> getPacientComplet(String pacientId) {
        return jdbcTemplate.queryForMap(
            "SELECT " +
            "  p.ID                                    AS \"id\", " +
            "  p.NUME                                  AS \"nume\", " +
            "  p.PRENUME                               AS \"prenume\", " +
            "  p.VARSTA                                AS \"varsta\", " +
            "  p.ESTE_COPIL                            AS \"esteCopil\", " +
            "  NVL(p.TELEFON, '')                      AS \"telefon\", " +
            "  NVL(p.ADRESA, '')                       AS \"adresa\", " +
            "  NVL(u.EMAIL, '')                        AS \"email\", " +
            "  NVL(t.NUME, '')                         AS \"tutoreNume\", " +
            "  NVL(t.PRENUME, '')                      AS \"tutorePrenume\", " +
            "  NVL(ab.STARE, 'INACTIV')                AS \"abonamentStare\", " +
            "  NVL(ab.TIP, '')                         AS \"abonamentTip\", " +
            "  TO_CHAR(ab.DATA_EXPIRARE,'YYYY-MM-DD')  AS \"abonamentExpira\" " +
            "FROM PACIENT p " +
            "LEFT JOIN UTILIZATOR u  ON u.ID = p.UTILIZATOR_ID " +
            "LEFT JOIN TUTORE t      ON t.ID = p.TUTORE_ID " +
            "LEFT JOIN ( " +
            "  SELECT PACIENT_ID, STARE, TIP, DATA_EXPIRARE " +
            "  FROM ( " +
            "    SELECT PACIENT_ID, STARE, TIP, DATA_EXPIRARE, " +
            "           ROW_NUMBER() OVER (PARTITION BY PACIENT_ID " +
            "             ORDER BY CASE WHEN STARE = 'ACTIV' THEN 0 ELSE 1 END, DATA_START DESC) RN " +
            "    FROM ABONAMENT " +
            "  ) WHERE RN = 1 " +
            ") ab ON ab.PACIENT_ID = p.ID " +
            "WHERE p.ID = ?",
            pacientId);
    }
    public String getPacientIdByUserId(String utilizatorId) {
        List<String> direct = jdbcTemplate.queryForList(
                "SELECT ID FROM PACIENT WHERE UTILIZATOR_ID = ?",
                String.class, utilizatorId);
        if (!direct.isEmpty()) return direct.get(0);
        List<String> viaTutore = jdbcTemplate.queryForList(
                "SELECT p.ID FROM PACIENT p " +
                "JOIN TUTORE t ON t.ID = p.TUTORE_ID " +
                "WHERE t.UTILIZATOR_ID = ? AND ROWNUM = 1",
                String.class, utilizatorId);
        return viaTutore.isEmpty() ? null : viaTutore.get(0);
    }

    public List<Map<String, Object>> getIstoricPacient(String pacientId) {
        return jdbcTemplate.queryForList(
            "SELECT " +
            "  ip.TIP_INTRARE                          AS \"tipIntrare\", " +
            "  ip.INREGISTRAT_LA                       AS \"inregistratLa\", " +
            "  co.DIAGNOSTIC_CONFIRMAT                 AS \"diagnosticConfirmat\", " +
            "  co.DECIZIE                              AS \"decizie\", " +
            "  fm.DIAGNOSTIC_PROVIZORIU_1              AS \"diagnosticProvizoriu1\", " +
            "  r.DIAGNOSTIC_ASOCIAT                    AS \"retetaDiagnostic\", " +
            "  tr.DESTINATIE                           AS \"trimitereDestinatie\", " +
            "  tr.URGENTA                              AS \"trimitereUrgenta\" " +
            "FROM ISTORIC_PACIENT ip " +
            "LEFT JOIN CONSULTATIE_ONLINE co  ON co.ID = ip.CONSULTATIE_ID " +
            "LEFT JOIN PROGRAMARE pr          ON pr.ID = co.PROGRAMARE_ID " +
            "LEFT JOIN CONSULTATIE_REQUEST cr ON cr.ID = pr.REQUEST_ID " +
            "LEFT JOIN FISA_MEDICALA fm       ON fm.REQUEST_ID = cr.ID " +
            "LEFT JOIN RETETA r               ON r.ID = ip.RETETA_ID " +
            "LEFT JOIN TRIMITERE tr           ON tr.ID = ip.TRIMITERE_ID " +
            "WHERE ip.PACIENT_ID = ? AND ROWNUM <= 50 " +
            "ORDER BY ip.INREGISTRAT_LA DESC",
            pacientId);
    }

    public List<Map<String, Object>> getAfectiuniCronice(String pacientId) {
        return jdbcTemplate.queryForList(
            "SELECT " +
            "  ID           AS \"id\", " +
            "  DENUMIRE     AS \"denumire\", " +
            "  CATEGORIE    AS \"categorie\", " +
            "  OBSERVATII   AS \"observatii\" " +
            "FROM AFECTIUNE_CRONICA WHERE PACIENT_ID = ? ORDER BY DIAGNOSTICAT_LA DESC",
            pacientId);
    }

    public List<Map<String, Object>> getProgramariPacient(String pacientId) {
        return jdbcTemplate.queryForList(
            "SELECT " +
            "  pr.ID                          AS \"programareId\", " +
            "  pr.DATA_ORA_START              AS \"dataOraStart\", " +
            "  pr.DATA_ORA_SFARSIT            AS \"dataOraSfarsit\", " +
            "  pr.DURATA_MINUTE               AS \"durataMinute\", " +
            "  pr.STARE                       AS \"stare\", " +
            "  d.NUME || ' ' || d.PRENUME     AS \"doctorNume\", " +
            "  d.SPECIALITATE                 AS \"specialitate\", " +
            "  cr.SIMPTOM_1                   AS \"simptom1\", " +
            "  cr.NIVEL_COMPLEXITATE          AS \"nivelComplexitate\", " +
            "  fm.DIAGNOSTIC_PROVIZORIU_1     AS \"diagnosticProvizoriu1\" " +
            "FROM PROGRAMARE pr " +
            "JOIN DOCTOR d ON d.ID = pr.DOCTOR_ID " +
            "JOIN CONSULTATIE_REQUEST cr ON cr.ID = pr.REQUEST_ID " +
            "LEFT JOIN FISA_MEDICALA fm ON fm.REQUEST_ID = cr.ID " +
            "WHERE cr.PACIENT_ID = ? ORDER BY pr.DATA_ORA_START DESC",
            pacientId);
    }
}
