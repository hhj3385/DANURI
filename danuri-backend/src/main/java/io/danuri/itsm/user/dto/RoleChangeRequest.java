package io.danuri.itsm.user.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class RoleChangeRequest {

    @NotBlank
    private String globalRole;
}
