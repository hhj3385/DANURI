package io.danuri.itsm.change.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.time.Instant;
import java.util.UUID;

@Data
public class ChangeCreateRequest {

    @NotNull
    private UUID projectId;

    @NotBlank
    private String title;

    @NotBlank
    private String description;

    @NotBlank
    private String changeType;

    private Instant plannedStartAt;
    private Instant plannedEndAt;
    private String rollbackPlan;
    private UUID rollbackTemplateId;
}
