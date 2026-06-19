package com.telemedicina.dto;

import lombok.Data;

import java.util.List;

@Data
public class RetetaDTO {
    private String retetaId;
    private String diagnosticAsociat;
    private boolean autoGenerata;
    private List<MedicamentDTO> medicamente;
}
