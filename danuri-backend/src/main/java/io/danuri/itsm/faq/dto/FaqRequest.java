package io.danuri.itsm.faq.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class FaqRequest {

    private String category;

    @NotBlank
    private String question;

    @NotBlank
    private String answer;

    private Boolean published;
}
