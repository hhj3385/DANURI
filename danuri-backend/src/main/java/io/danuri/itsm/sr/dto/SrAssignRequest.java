package io.danuri.itsm.sr.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.util.UUID;

@Data
public class SrAssignRequest {

    @NotNull
    private UUID handlerId;
}
