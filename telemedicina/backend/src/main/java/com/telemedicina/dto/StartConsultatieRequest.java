package com.telemedicina.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class StartConsultatieRequest {
    @NotBlank
    private String simptom1;
    private String simptom2;
    private String simptom3;
}
