package io.danuri.itsm.auth;

import io.danuri.itsm.test.support.IntegrationTestSupport;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpStatus;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
@Transactional
class AuthIntegrationTest extends IntegrationTestSupport {

    @Test
    void login_success_returns_tokens() {
        var response = rest.postForEntity("/api/v1/auth/login",
                Map.of("email", "admin@danuri.local", "password", "password"), Map.class);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(extractNestedString(response, "data", "accessToken")).isNotBlank();
        assertThat(extractNestedString(response, "data", "refreshToken")).isNotBlank();

        @SuppressWarnings("unchecked")
        Map<String, Object> user = (Map<String, Object>) ((Map<?, ?>) response.getBody().get("data")).get("user");
        assertThat(user.get("email")).isEqualTo("admin@danuri.local");
    }

    @Test
    void login_wrongPassword_returns401() {
        var response = rest.postForEntity("/api/v1/auth/login",
                Map.of("email", "admin@danuri.local", "password", "wrong"), Map.class);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
        @SuppressWarnings("unchecked")
        Map<String, Object> error = (Map<String, Object>) response.getBody().get("error");
        assertThat(error.get("code")).isEqualTo("INVALID_CREDENTIALS");
    }

    @Test
    void login_unknownEmail_returns401() {
        var response = rest.postForEntity("/api/v1/auth/login",
                Map.of("email", "unknown@danuri.local", "password", "any"), Map.class);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
    }

    @Test
    void login_emptyEmail_returns400() {
        var response = rest.postForEntity("/api/v1/auth/login",
                Map.of("email", "", "password", "password"), Map.class);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
    }

    @Test
    void refresh_withValidToken_returnsNewAccessToken() {
        String refreshToken = loginAndGetRefreshToken();
        var response = rest.postForEntity("/api/v1/auth/refresh",
                Map.of("refreshToken", refreshToken), Map.class);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(extractNestedString(response, "data", "accessToken")).isNotBlank();
    }

    @Test
    void refresh_withAccessToken_returns401() {
        String accessToken = loginAndGetAccessToken();
        var response = rest.postForEntity("/api/v1/auth/refresh",
                Map.of("refreshToken", accessToken), Map.class);

        assertThat(response.getStatusCode().is4xxClientError()).isTrue();
    }

    @Test
    void refresh_withGarbage_returns401() {
        var response = rest.postForEntity("/api/v1/auth/refresh",
                Map.of("refreshToken", "garbage.token.value"), Map.class);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
    }
}
