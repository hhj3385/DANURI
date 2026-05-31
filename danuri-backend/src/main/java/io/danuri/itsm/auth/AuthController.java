package io.danuri.itsm.auth;

import io.danuri.itsm.auth.dto.LoginRequest;
import io.danuri.itsm.auth.dto.LoginResponse;
import io.danuri.itsm.auth.dto.LogoutRequest;
import io.danuri.itsm.auth.dto.RefreshRequest;
import io.danuri.itsm.auth.dto.RegisterRequest;
import io.danuri.itsm.common.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
@Tag(name = "인증", description = "로그인 · 회원가입 · 로그아웃 · 토큰 갱신")
public class AuthController {

    private final AuthService authService;

    @PostMapping("/login")
    @Operation(summary = "로그인", description = "이메일/비밀번호로 JWT 발급")
    public ApiResponse<LoginResponse> login(@Valid @RequestBody LoginRequest request) {
        return ApiResponse.ok(authService.login(request));
    }

    @PostMapping("/register")
    @Operation(summary = "회원가입", description = "이메일/비밀번호로 일반 계정 생성 후 자동 로그인 (global_role=general)")
    public ApiResponse<LoginResponse> register(@Valid @RequestBody RegisterRequest request) {
        return ApiResponse.ok(authService.register(request));
    }

    @PostMapping("/logout")
    @Operation(summary = "로그아웃", description = "Access/Refresh 토큰을 무효화(denylist)")
    public ApiResponse<Void> logout(HttpServletRequest httpRequest,
                                    @RequestBody(required = false) LogoutRequest request) {
        authService.logout(extractBearer(httpRequest), request);
        return ApiResponse.ok(null);
    }

    @PostMapping("/refresh")
    @Operation(summary = "토큰 갱신", description = "Refresh Token으로 새 Access Token 발급")
    public ApiResponse<LoginResponse> refresh(@Valid @RequestBody RefreshRequest request) {
        return ApiResponse.ok(authService.refresh(request));
    }

    private String extractBearer(HttpServletRequest request) {
        String header = request.getHeader(HttpHeaders.AUTHORIZATION);
        if (header != null && header.startsWith("Bearer ")) {
            return header.substring(7);
        }
        return null;
    }
}
