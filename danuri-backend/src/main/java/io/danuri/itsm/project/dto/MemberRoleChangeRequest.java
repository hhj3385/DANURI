package io.danuri.itsm.project.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class MemberRoleChangeRequest {

    @NotBlank
    private String localRole; // project_owner | approver | handler | requestor | viewer
}
