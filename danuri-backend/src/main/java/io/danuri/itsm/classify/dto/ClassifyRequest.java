package io.danuri.itsm.classify.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class ClassifyRequest {

    @NotBlank
    private String title;

    private String description;
}
