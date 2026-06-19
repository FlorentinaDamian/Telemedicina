package com.telemedicina.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

import java.util.List;

@Data
public class FinalizeazaRequest {
    @NotBlank
    private String diagnosticConfirmat;
    private String observatiiDoctor;
    @NotBlank
    private String decizia;
    private List<MedicamentDTO> medicamente;
    private String trimiterreDestinatie;
    private String trimiterreMotiv;
    private String trimiterreUrgenta;
}
