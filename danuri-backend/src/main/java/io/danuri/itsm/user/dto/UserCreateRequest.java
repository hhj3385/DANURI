package io.danuri.itsm.user.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class UserCreateRequest {

    @NotBlank
    @Email
    private String email;

    @NotBlank
    private String displayName;

    @NotBlank
    private String globalRole; // super_admin | internal | customer | general

    /** 선택 — 미지정 시 비밀번호 없이 생성(LDAP/초기화 대상). */
    private String password;
}
