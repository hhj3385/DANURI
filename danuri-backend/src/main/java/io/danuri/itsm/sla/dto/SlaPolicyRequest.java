package io.danuri.itsm.sla.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.Data;

@Data
public class SlaPolicyRequest {

    @NotBlank
    private String category;

    @Pattern(regexp = "high|medium|low", message = "priority는 high|medium|low")
    private String priority;

    @Min(1)
    private int resolutionHours;

    @Min(1)
    private int responseHours;
}
