package com.telemedicina.dto;

import lombok.Data;

@Data
public class MedicamentDTO {
    private String denumire;
    private String doza;
    private String frecventa;
    private int durataZile;
    private String instructiuni;
}
