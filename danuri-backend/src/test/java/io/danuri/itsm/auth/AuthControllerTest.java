package io.danuri.itsm.auth;

import io.danuri.itsm.auth.dto.LoginRequest;
import io.danuri.itsm.auth.dto.LoginResponse;
import io.danuri.itsm.auth.dto.RefreshRequest;
import io.danuri.itsm.common.exception.BusinessException;
import io.danuri.itsm.common.exception.GlobalExceptionHandler;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.util.UUID;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = AuthController.class)
@AutoConfigureMockMvc(addFilters = false)
@Import(GlobalExceptionHandler.class)
class AuthControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private AuthService authService;

    // JwtAuthenticationFilter는 Filter라 @WebMvcTest 슬라이스에 포함됨 — 의존성 모킹 필요
    @MockBean
    private JwtProvider jwtProvider;

    @MockBean
    private TokenDenylistRepository tokenDenylistRepository;

    @Test
    void login_success() throws Exception {
        LoginResponse response = LoginResponse.builder()
                .accessToken("access-token")
                .refreshToken("refresh-token")
                .expiresIn(900)
                .user(LoginResponse.UserInfo.builder()
                        .id(UUID.randomUUID())
                        .email("admin@danuri.local")
                        .displayName("관리자")
                        .globalRole("internal")
                        .tenantId(UUID.randomUUID())
                        .build())
                .build();
        when(authService.login(any(LoginRequest.class))).thenReturn(response);

        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"admin@danuri.local","password":"password"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.accessToken").value("access-token"));
    }

    @Test
    void login_invalidPassword_returns401() throws Exception {
        when(authService.login(any(LoginRequest.class)))
                .thenThrow(BusinessException.unauthorized("INVALID_CREDENTIALS", "이메일 또는 비밀번호가 올바르지 않습니다."));

        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"admin@danuri.local","password":"wrong"}
                                """))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error.code").value("INVALID_CREDENTIALS"));
    }

    @Test
    void refresh_success() throws Exception {
        LoginResponse response = LoginResponse.builder()
                .accessToken("new-access")
                .refreshToken("refresh-token")
                .expiresIn(900)
                .build();
        when(authService.refresh(any(RefreshRequest.class))).thenReturn(response);

        mockMvc.perform(post("/api/v1/auth/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"refreshToken":"refresh-token"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.accessToken").value("new-access"));
    }
}
