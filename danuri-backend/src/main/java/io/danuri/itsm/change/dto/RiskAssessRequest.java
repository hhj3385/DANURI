package io.danuri.itsm.change.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.Data;

@Data
public class RiskAssessRequest {

    @NotBlank
    @Pattern(regexp = "high|medium|low", message = "impactLevel은 high, medium, low 중 하나여야 합니다.")
    private String impactLevel;

    @NotBlank
    @Pattern(regexp = "high|medium|low", message = "urgencyLevel은 high, medium, low 중 하나여야 합니다.")
    private String urgencyLevel;
}
