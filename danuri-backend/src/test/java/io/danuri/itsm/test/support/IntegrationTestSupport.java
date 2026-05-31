package io.danuri.itsm.test.support;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.util.Map;
import java.util.UUID;

/**
 * 통합 테스트 공통 베이스. 실제 PostgreSQL(Testcontainers)에 Flyway 마이그레이션(V1~V9)을
 * 적용해 PG 전용 트리거·JSONB·INET를 검증한다.
 *
 * Docker가 없거나(또는 클라이언트 호환 불가) 환경에서는 disabledWithoutDocker=true로
 * 통합 테스트를 자동 스킵한다 — 단위 테스트는 항상 실행되어 빌드가 깨지지 않는다.
 */
@Testcontainers(disabledWithoutDocker = true)
public abstract class IntegrationTestSupport {

    protected static final UUID PROJECT_ID = UUID.fromString("44444444-4444-4444-4444-444444444444");

    @Container
    protected static final PostgreSQLContainer<?> POSTGRES =
            new PostgreSQLContainer<>("postgres:15-alpine")
                    .withDatabaseName("danuri")
                    .withUsername("danuri")
                    .withPassword("danuri");

    @DynamicPropertySource
    static void datasourceProperties(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", POSTGRES::getJdbcUrl);
        registry.add("spring.datasource.username", POSTGRES::getUsername);
        registry.add("spring.datasource.password", POSTGRES::getPassword);
    }

    @Autowired
    protected TestRestTemplate rest;

    protected String loginAndGetAccessToken() {
        var body = Map.of("email", "admin@danuri.local", "password", "password");
        var response = rest.postForEntity("/api/v1/auth/login", body, Map.class);
        return extractNestedString(response, "data", "accessToken");
    }

    protected String loginAndGetRefreshToken() {
        var body = Map.of("email", "admin@danuri.local", "password", "password");
        var response = rest.postForEntity("/api/v1/auth/login", body, Map.class);
        return extractNestedString(response, "data", "refreshToken");
    }

    protected HttpHeaders bearerHeaders(String accessToken) {
        var headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.setBearerAuth(accessToken);
        return headers;
    }

    @SuppressWarnings("unchecked")
    protected static String extractNestedString(ResponseEntity<Map> response, String level1, String level2) {
        Map<String, Object> root = response.getBody();
        if (root == null) {
            throw new IllegalStateException("empty response body");
        }
        Map<String, Object> data = (Map<String, Object>) root.get(level1);
        return (String) data.get(level2);
    }

    protected ResponseEntity<Map> exchangeWithBearer(String accessToken, HttpMethod method, String url, Object body) {
        var entity = new HttpEntity<>(body, bearerHeaders(accessToken));
        return rest.exchange(url, method, entity, Map.class);
    }
}
