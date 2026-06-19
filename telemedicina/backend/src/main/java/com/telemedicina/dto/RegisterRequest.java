package com.telemedicina.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.time.LocalDate;

@Data
public class RegisterRequest {
    @Email
    @NotBlank
    private String email;

    @NotBlank
    @Size(min = 8)
    private String parola;

    @NotBlank
    private String tip;

    @NotBlank
    private String nume;

    @NotBlank
    private String prenume;

    private LocalDate dataNastere;
    private String telefon;
    private String adresa;
    private String cnp;
    private String copiNume;
    private String copiPrenume;
    private LocalDate copiDataNastere;
    private String copiCnp;
}
