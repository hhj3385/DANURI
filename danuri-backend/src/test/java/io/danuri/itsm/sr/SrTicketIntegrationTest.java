package io.danuri.itsm.sr;

import io.danuri.itsm.test.support.IntegrationTestSupport;
import org.junit.jupiter.api.Disabled;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
@Transactional
class SrTicketIntegrationTest extends IntegrationTestSupport {

    private Map<String, Object> createSrPayload(String title, String category) {
        return Map.of(
                "title", title,
                "description", "integration test",
                "category", category,
                "projectId", PROJECT_ID.toString()
        );
    }

    @Test
    void createSr_authenticated_returnsNewTicket() {
        String token = loginAndGetAccessToken();
        var response = exchangeWithBearer(token, HttpMethod.POST, "/api/v1/sr",
                createSrPayload("테스트 SR", "서비스 요청"));

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        @SuppressWarnings("unchecked")
        Map<String, Object> data = (Map<String, Object>) response.getBody().get("data");
        assertThat((String) data.get("ticketNo")).matches("SR-\\d{4}-\\d{5}");
        assertThat(data.get("status")).isEqualTo("new");
    }

    @Test
    void createSr_missingTitle_returns400() {
        String token = loginAndGetAccessToken();
        var payload = Map.of(
                "title", "",
                "description", "desc",
                "category", "장애",
                "projectId", PROJECT_ID.toString()
        );
        var response = exchangeWithBearer(token, HttpMethod.POST, "/api/v1/sr", payload);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
    }

    @Test
    @Disabled("category validation not implemented — MASTER_SPEC Decision 2 pending")
    void createSr_invalidCategory_returns400() {
        String token = loginAndGetAccessToken();
        var response = exchangeWithBearer(token, HttpMethod.POST, "/api/v1/sr",
                createSrPayload("test", "변경"));

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
    }

    @Test
    void listSr_returnsPaginated() {
        String token = loginAndGetAccessToken();
        for (int i = 0; i < 3; i++) {
            exchangeWithBearer(token, HttpMethod.POST, "/api/v1/sr",
                    createSrPayload("목록 테스트 " + i, "문의"));
        }

        var response = exchangeWithBearer(token, HttpMethod.GET, "/api/v1/sr?page=0&size=2", null);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        @SuppressWarnings("unchecked")
        Map<String, Object> data = (Map<String, Object>) response.getBody().get("data");
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> content = (List<Map<String, Object>>) data.get("content");
        assertThat(content).hasSize(2);
        assertThat(((Number) data.get("totalElements")).intValue()).isGreaterThanOrEqualTo(3);
    }

    @Test
    void listSr_filterByStatus() {
        String token = loginAndGetAccessToken();
        var first = exchangeWithBearer(token, HttpMethod.POST, "/api/v1/sr",
                createSrPayload("필터 A", "문의"));
        var second = exchangeWithBearer(token, HttpMethod.POST, "/api/v1/sr",
                createSrPayload("필터 B", "문의"));

        @SuppressWarnings("unchecked")
        String secondId = (String) ((Map<String, Object>) second.getBody().get("data")).get("id");
        exchangeWithBearer(token, HttpMethod.PATCH, "/api/v1/sr/" + secondId + "/status",
                Map.of("toStatus", "assigned"));

        var response = exchangeWithBearer(token, HttpMethod.GET, "/api/v1/sr?status=new", null);

        @SuppressWarnings("unchecked")
        List<Map<String, Object>> content = (List<Map<String, Object>>)
                ((Map<String, Object>) response.getBody().get("data")).get("content");
        assertThat(content).allMatch(item -> "new".equals(item.get("status")));
        assertThat(content.stream().map(i -> i.get("id")).toList())
                .doesNotContain(secondId);
    }

    @Test
    void getSrDetail_returnsCommentsAndHistory() {
        String token = loginAndGetAccessToken();
        var created = exchangeWithBearer(token, HttpMethod.POST, "/api/v1/sr",
                createSrPayload("상세 테스트", "서비스 요청"));
        @SuppressWarnings("unchecked")
        String id = (String) ((Map<String, Object>) created.getBody().get("data")).get("id");

        exchangeWithBearer(token, HttpMethod.POST, "/api/v1/sr/" + id + "/comments",
                Map.of("content", "처리 메모"));
        exchangeWithBearer(token, HttpMethod.PATCH, "/api/v1/sr/" + id + "/status",
                Map.of("toStatus", "assigned"));

        var detail = exchangeWithBearer(token, HttpMethod.GET, "/api/v1/sr/" + id, null);

        @SuppressWarnings("unchecked")
        Map<String, Object> data = (Map<String, Object>) detail.getBody().get("data");
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> comments = (List<Map<String, Object>>) data.get("comments");
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> history = (List<Map<String, Object>>) data.get("statusHistory");
        assertThat(comments).isNotEmpty();
        assertThat(history).isNotEmpty();
    }

    @Test
    void changeStatus_validTransition_success() {
        String token = loginAndGetAccessToken();
        var created = exchangeWithBearer(token, HttpMethod.POST, "/api/v1/sr",
                createSrPayload("상태 전환", "장애"));
        @SuppressWarnings("unchecked")
        String id = (String) ((Map<String, Object>) created.getBody().get("data")).get("id");

        var response = exchangeWithBearer(token, HttpMethod.PATCH, "/api/v1/sr/" + id + "/status",
                Map.of("toStatus", "assigned"));

        @SuppressWarnings("unchecked")
        Map<String, Object> data = (Map<String, Object>) response.getBody().get("data");
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(data.get("status")).isEqualTo("assigned");
    }

    @Test
    void changeStatus_invalidTransition_throws() {
        String token = loginAndGetAccessToken();
        var created = exchangeWithBearer(token, HttpMethod.POST, "/api/v1/sr",
                createSrPayload("잘못된 전환", "문의"));
        @SuppressWarnings("unchecked")
        String id = (String) ((Map<String, Object>) created.getBody().get("data")).get("id");

        var response = exchangeWithBearer(token, HttpMethod.PATCH, "/api/v1/sr/" + id + "/status",
                Map.of("toStatus", "resolved"));

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
        @SuppressWarnings("unchecked")
        Map<String, Object> error = (Map<String, Object>) response.getBody().get("error");
        assertThat(error.get("code")).isNotNull();
    }

    @Test
    void changeStatus_fromClosed_throws() {
        String token = loginAndGetAccessToken();
        var created = exchangeWithBearer(token, HttpMethod.POST, "/api/v1/sr",
                createSrPayload("종료 후 전환", "장애"));
        @SuppressWarnings("unchecked")
        String id = (String) ((Map<String, Object>) created.getBody().get("data")).get("id");

        for (String status : List.of("assigned", "in_progress", "resolved", "closed")) {
            exchangeWithBearer(token, HttpMethod.PATCH, "/api/v1/sr/" + id + "/status",
                    Map.of("toStatus", status));
        }

        var response = exchangeWithBearer(token, HttpMethod.PATCH, "/api/v1/sr/" + id + "/status",
                Map.of("toStatus", "new"));

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
    }

    @Test
    void addComment_appendsToHistory() {
        String token = loginAndGetAccessToken();
        var created = exchangeWithBearer(token, HttpMethod.POST, "/api/v1/sr",
                createSrPayload("댓글 테스트", "문의"));
        @SuppressWarnings("unchecked")
        String id = (String) ((Map<String, Object>) created.getBody().get("data")).get("id");

        var commentResponse = exchangeWithBearer(token, HttpMethod.POST, "/api/v1/sr/" + id + "/comments",
                Map.of("content", "처리 완료"));

        assertThat(commentResponse.getStatusCode()).isEqualTo(HttpStatus.OK);

        var detail = exchangeWithBearer(token, HttpMethod.GET, "/api/v1/sr/" + id, null);
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> comments = (List<Map<String, Object>>)
                ((Map<String, Object>) detail.getBody().get("data")).get("comments");
        assertThat(comments.stream().map(c -> c.get("content")).toList()).contains("처리 완료");

        var deleteAttempt = rest.exchange("/api/v1/sr/" + id + "/comments/any-id",
                HttpMethod.DELETE, new org.springframework.http.HttpEntity<>(bearerHeaders(token)), Map.class);
        assertThat(deleteAttempt.getStatusCode().is4xxClientError()).isTrue();
    }
}
