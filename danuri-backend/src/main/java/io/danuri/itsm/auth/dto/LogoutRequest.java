package io.danuri.itsm.auth.dto;

import lombok.Data;

@Data
public class LogoutRequest {

    // Access Token은 Authorization 헤더에서 읽고, Refresh Token은 본문으로 받아 함께 무효화한다.
    private String refreshToken;
}
