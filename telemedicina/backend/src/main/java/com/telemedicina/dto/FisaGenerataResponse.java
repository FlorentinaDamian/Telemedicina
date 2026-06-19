package com.telemedicina.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

import java.util.List;

@Data
@AllArgsConstructor
public class FisaGenerataResponse {
    private String requestId;
    private String fisaId;
    private String templateCod;
    private boolean urgenta;
    private List<IntrebareDTO> intrebari;
}
