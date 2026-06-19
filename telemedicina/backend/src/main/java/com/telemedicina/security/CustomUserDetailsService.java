package com.telemedicina.security;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;

@Service
public class CustomUserDetailsService implements UserDetailsService {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Override
    public UserDetails loadUserByUsername(String email) throws UsernameNotFoundException {
        List<Map<String, Object>> rows = jdbcTemplate.queryForList(
                "SELECT ID, EMAIL, PAROLA_HASH, TIP FROM UTILIZATOR WHERE EMAIL = ?", email);

        if (rows.isEmpty()) {
            throw new UsernameNotFoundException("Utilizator negasit: " + email);
        }

        Map<String, Object> row = rows.get(0);
        System.out.println(">>> TOATE CHEILE RETURNATE DIN DB: " + row.keySet());
        String hashDinDB = row.containsKey("PAROLA_HASH") ?
                (String) row.get("PAROLA_HASH") : (String) row.get("parola_hash");

        String tipUtilizator = row.containsKey("TIP") ?
                (String) row.get("TIP") : (String) row.get("tip");

        System.out.println(">>> HASH EXTRACTS DIN DB: " + hashDinDB);
        System.out.println(">>> TIP UTILIZATOR DIN DB: " + tipUtilizator);
        return User.builder()
                .username(email)
                .password(hashDinDB)
                .authorities(List.of(new SimpleGrantedAuthority("ROLE_" + tipUtilizator)))
                .build();
    }
}
