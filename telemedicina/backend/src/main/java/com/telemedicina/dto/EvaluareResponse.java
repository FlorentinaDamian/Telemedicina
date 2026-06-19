package com.telemedicina.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class EvaluareResponse {
    private String diagnostic1;
    private String diagnostic2;
    private int nivelComplexitate;
    private boolean redirectionatUrgente;
    private RetetaDTO reteta;
    private ProgramareDTO programare;
}
