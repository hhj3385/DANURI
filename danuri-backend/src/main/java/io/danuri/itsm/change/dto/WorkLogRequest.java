package io.danuri.itsm.change.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class WorkLogRequest {

    @NotBlank
    private String content;

    private String logType;

    private Boolean success;
    private String reason;
}
