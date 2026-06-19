package com.telemedicina.dto;

import lombok.Data;

import java.util.List;

@Data
public class IntrebareDTO {
    private String id;
    private String tip;
    private String text;
    private List<String> optiuni;
    private boolean obligatoriu;
}
