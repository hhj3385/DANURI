package io.danuri.itsm.sr.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class SrStatusChangeRequest {

    @NotBlank
    private String toStatus;

    private String reason;
}
