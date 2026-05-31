package io.danuri.itsm.project.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class MemberInviteRequest {

    @NotBlank
    @Email
    private String email;

    @NotBlank
    private String localRole; // project_owner | approver | handler | requestor | viewer
}
