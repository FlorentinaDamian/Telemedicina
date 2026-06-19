package com.telemedicina.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class CompleteazaFisaRequest {
    @NotBlank
    private String fisaId;
    private String raspunsuriJson;
}
