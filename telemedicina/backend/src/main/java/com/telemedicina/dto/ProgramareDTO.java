package com.telemedicina.dto;

import lombok.Data;

import java.time.LocalDateTime;

@Data
public class ProgramareDTO {
    private String programareId;
    private String doctorNume;
    private LocalDateTime dataOraStart;
    private int durataMinute;
    private String stare;
}
