package com.telemedicina.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class CumparaAbonamentRequest {
    @NotBlank
    private String tip;
}
