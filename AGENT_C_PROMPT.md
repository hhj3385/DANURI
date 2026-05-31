# Agent C (Codex) — 테스트 & 문서화 지시서

> **역할:** DANURI ITSM QA / 문서화 담당  
> **사용 방법:** `codex < AGENT_C_PROMPT.md`  
> **작업 디렉토리:** `c:\Users\az200\OneDrive\Desktop\danuri itsm\danuri-backend\`  
> **참조:** MASTER_SPEC.md (상위 디렉토리), 기존 테스트 파일 확인 후 작성

---

## 선행 확인 사항

시작 전 아래 파일을 읽어라:
- `src/test/java/io/danuri/itsm/auth/AuthControllerTest.java` — 기존 패턴 파악
- `src/test/java/io/danuri/itsm/sr/SrTicketServiceTest.java` — 기존 패턴 파악
- `src/main/resources/application-test.yml` — H2 설정 확인
- `src/main/java/io/danuri/itsm/sr/SrStatus.java` — 상태 전환 맵 확인

---

## Task 1 — 통합 테스트 (Integration Tests)

> H2 in-memory DB + Spring Boot Test 사용. Mock 없음 — 실제 DB 레이어까지 테스트.

### 1-A. `AuthIntegrationTest.java`

**파일 위치:** `src/test/java/io/danuri/itsm/auth/AuthIntegrationTest.java`

**어노테이션:**
```java
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
@Transactional
```

**테스트 케이스 (7개):**

```
1. login_success_returns_tokens
   - POST /api/v1/auth/login { email: "admin@danuri.local", password: "password" }
   - 검증: HTTP 200, data.accessToken != null, data.refreshToken != null
   - 검증: data.user.email == "admin@danuri.local"

2. login_wrongPassword_returns401
   - POST /api/v1/auth/login { email: "admin@danuri.local", password: "wrong" }
   - 검증: HTTP 401, error.code == "BAD_CREDENTIALS" (또는 유사한 오류 코드)

3. login_unknownEmail_returns401
   - POST /api/v1/auth/login { email: "unknown@danuri.local", password: "any" }
   - 검증: HTTP 401

4. login_emptyEmail_returns400
   - POST /api/v1/auth/login { email: "", password: "password" }
   - 검증: HTTP 400 (validation error)

5. refresh_withValidToken_returnsNewAccessToken
   - 먼저 로그인으로 refreshToken 획득
   - POST /api/v1/auth/refresh { refreshToken: "..." }
   - 검증: HTTP 200, data.accessToken != null (새 토큰)

6. refresh_withAccessToken_returns400
   - 로그인 후 accessToken을 refresh 엔드포인트에 사용
   - 검증: HTTP 400 또는 401 (refresh token이 아님)

7. refresh_withGarbage_returns401
   - POST /api/v1/auth/refresh { refreshToken: "garbage.token.value" }
   - 검증: HTTP 401
```

---

### 1-B. `SrTicketIntegrationTest.java`

**파일 위치:** `src/test/java/io/danuri/itsm/sr/SrTicketIntegrationTest.java`

**어노테이션:** `@SpringBootTest`, `@ActiveProfiles("test")`, `@Transactional`

**테스트 케이스 (10개):**

```
사전 설정: 로그인 후 accessToken을 Authorization 헤더에 사용

1. createSr_authenticated_returnsNewTicket
   - POST /api/v1/sr { title, description, category:"서비스 요청", projectId }
   - 검증: HTTP 201, data.ticketNo 형식 "SR-{YEAR}-{숫자5자리}" 확인
   - 검증: data.status == "new"

2. createSr_missingTitle_returns400
   - POST /api/v1/sr { title: "", description: "...", category: "장애", projectId }
   - 검증: HTTP 400

3. createSr_invalidCategory_returns400
   - POST /api/v1/sr { title: "test", description: "...", category: "변경", projectId }
   - 검증: HTTP 400 (변경은 SR 유형으로 허용 안 됨 — MASTER_SPEC Decision 2)
   - 주의: 현재 서버에서 category 검증 로직이 없을 수 있음. 
           없으면 이 테스트는 TODO 주석과 함께 @Disabled로 마킹하고 보고서에 기재.

4. listSr_returnsPaginated
   - SR 3개 생성 후
   - GET /api/v1/sr?page=0&size=2
   - 검증: data 배열 길이 2, meta.total >= 3

5. listSr_filterByStatus
   - SR 2개 생성 → 1개만 상태 변경
   - GET /api/v1/sr?status=new
   - 검증: 상태 변경된 것은 목록에 없음

6. getSrDetail_returnsCommentsAndHistory
   - SR 생성 → 댓글 추가 → 상태 변경
   - GET /api/v1/sr/{id}
   - 검증: comments 배열에 댓글 포함, statusHistory 배열에 이력 포함

7. changeStatus_validTransition_success
   - SR 생성 (status=new) → PATCH /api/v1/sr/{id}/status { toStatus: "assigned" }
   - 검증: HTTP 200, data.status == "assigned"

8. changeStatus_invalidTransition_throws
   - SR 생성 (status=new) → PATCH status { toStatus: "resolved" }
   - 검증: HTTP 400 또는 422, error.code 포함

9. changeStatus_fromClosed_throws
   - SR을 closed 상태까지 전환 (new→assigned→in_progress→resolved→closed)
   - PATCH status { toStatus: "new" }
   - 검증: HTTP 400 또는 422

10. addComment_appendsToHistory
    - SR 생성 → POST /api/v1/sr/{id}/comments { content: "처리 완료" }
    - 검증: HTTP 201
    - GET /api/v1/sr/{id} → comments 배열에 해당 댓글 포함
    - 검증: 댓글 삭제 엔드포인트 없음 (DELETE /sr/{id}/comments/{cid} → 404 또는 405)
```

---

### 1-C. `SrImmutabilityTest.java`

**파일 위치:** `src/test/java/io/danuri/itsm/sr/SrImmutabilityTest.java`

**목적:** DB 레벨 불변성 트리거 검증 (MASTER_SPEC §3.1)

**어노테이션:** `@SpringBootTest`, `@ActiveProfiles("test")`, **`@Transactional` 없음** (트리거 테스트는 커밋 필요)

```
1. updateTitle_triggerBlocksMutation
   - SR 생성 후 JPA EntityManager 또는 JdbcTemplate으로 직접 UPDATE
   - UPDATE sr_ticket SET title='변경됨' WHERE id=?
   - 검증: DataIntegrityViolationException 또는 JpaSystemException 발생
   - 검증: 예외 메시지에 "immutable" 포함

2. updateDescription_triggerBlocksMutation
   - 동일 패턴, description 필드

3. updateCategory_triggerBlocksMutation
   - 동일 패턴, category 필드

4. updateStatus_allowed
   - status 필드는 수정 가능
   - UPDATE sr_ticket SET status='assigned' WHERE id=?
   - 검증: 예외 없음 (트리거 대상 아님)

5. auditLog_cannotBeUpdated
   - audit_log에 직접 UPDATE 시도
   - 검증: 예외 발생 (append-only 트리거)

6. auditLog_cannotBeDeleted
   - audit_log에 직접 DELETE 시도
   - 검증: 예외 발생 (append-only 트리거)
```

---

## Task 2 — 단위 테스트 보강 (Unit Tests)

### 2-A. `SrStatusTest.java` — 상태 머신 전체 경우의 수

**파일 위치:** `src/test/java/io/danuri/itsm/sr/SrStatusTest.java`

**MASTER_SPEC §7.1 기준 전체 허용/거부 케이스:**

```java
// 허용 케이스 (각각 @Test)
@ParameterizedTest
@CsvSource({
    "new, assigned",
    "new, error",
    "assigned, in_progress",
    "assigned, reassign",
    "assigned, error",
    "in_progress, resolved",
    "in_progress, reassign",
    "in_progress, error",
    "reassign, in_progress",
    "reassign, error",
    "resolved, closed",
    "error, new",
    "error, assigned",
    "ai_pending, new",
    "ai_pending, unclassified",
    "unclassified, new",
    "unclassified, assigned",
})
void allowedTransitions_noException(String from, String to) {
    assertDoesNotThrow(() -> SrStatus.valueOf(from.toUpperCase())
        .validateTransition(SrStatus.valueOf(to.toUpperCase())));
}

// 거부 케이스 (불가능한 전환)
@ParameterizedTest
@CsvSource({
    "new, resolved",
    "new, closed",
    "new, in_progress",
    "assigned, resolved",
    "assigned, closed",
    "resolved, in_progress",
    "closed, new",        // closed는 전환 불가
    "closed, assigned",
    "closed, error",
})
void disallowedTransitions_throwException(String from, String to) {
    assertThrows(Exception.class, () -> SrStatus.valueOf(from.toUpperCase())
        .validateTransition(SrStatus.valueOf(to.toUpperCase())));
}
```

### 2-B. `RiskMatrixTest.java` — 이중 위험 평가 매트릭스

**파일 위치:** `src/test/java/io/danuri/itsm/change/RiskMatrixTest.java`

**Agent A가 RiskMatrix.java를 구현한 후 이 파일 작성:**

```
MASTER_SPEC §3.2 매트릭스 전체 9가지 경우:

impact=high,  urgency=high   → ECAB
impact=high,  urgency=medium → ECAB
impact=high,  urgency=low    → CAB
impact=medium,urgency=high   → ECAB
impact=medium,urgency=medium → CAB
impact=medium,urgency=low    → CAB
impact=low,   urgency=high   → CAB
impact=low,   urgency=medium → CAB
impact=low,   urgency=low    → CAB

@ParameterizedTest로 9케이스 전부 커버.
잘못된 level 값("invalid") 입력 시 IllegalArgumentException 발생 검증도 추가.
```

---

## Task 3 — Swagger / OpenAPI 어노테이션 추가

> 기존 코드를 수정하되, 로직은 건드리지 말 것. 어노테이션만 추가.

### 3-A. `AuthController.java`

```java
@Tag(name = "인증", description = "로그인 · 토큰 갱신")

@Operation(summary = "로그인", description = "이메일/비밀번호로 JWT 발급")
@ApiResponse(responseCode = "200", description = "로그인 성공")
@ApiResponse(responseCode = "401", description = "인증 실패")

@Operation(summary = "토큰 갱신", description = "Refresh Token으로 새 Access Token 발급")
@ApiResponse(responseCode = "200", description = "갱신 성공")
@ApiResponse(responseCode = "401", description = "유효하지 않은 Refresh Token")
```

### 3-B. `SrTicketController.java`

```java
@Tag(name = "SR 관리", description = "서비스 요청 · 장애 · 문의 티켓 처리")

// 각 엔드포인트마다:
@Operation(summary = "SR 목록 조회")
@Parameter(name = "status", description = "상태 필터 (new|assigned|in_progress|...)")
@Parameter(name = "category", description = "유형 필터")
@Parameter(name = "page", description = "페이지 번호 (0부터)")
@Parameter(name = "size", description = "페이지 크기 (기본 20)")

@Operation(summary = "SR 생성", description = "포털 또는 위젯에서 SR 등록. 비인증 가능 (위젯 키 필요)")

@Operation(summary = "SR 상세 조회", description = "댓글·상태이력 포함")

@Operation(summary = "SR 상태 전환", description = "허용된 전환만 가능. MASTER_SPEC §7.1 참조")

@Operation(summary = "댓글(메모) 추가", description = "Append-only. 삭제 불가.")
```

### 3-C. OpenAPI 전역 설정

`src/main/java/io/danuri/itsm/config/OpenApiConfig.java` 생성:

```java
@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI danuriOpenAPI() {
        return new OpenAPI()
            .info(new Info()
                .title("DANURI ITSM API")
                .description("ITIL 4 기반 통합 IT서비스 관리 시스템 — MASTER_SPEC v0.1 기준")
                .version("v1.0"))
            .components(new Components()
                .addSecuritySchemes("bearerAuth",
                    new SecurityScheme()
                        .type(SecurityScheme.Type.HTTP)
                        .scheme("bearer")
                        .bearerFormat("JWT")))
            .addSecurityItem(new SecurityRequirement().addList("bearerAuth"));
    }
}
```

---

## Task 4 — HTTP 요청 파일 생성 (개발 편의용)

**파일 위치:** `danuri-backend/http/api-test.http`

IntelliJ IDEA / VS Code REST Client 형식:

```http
### 로그인
POST http://localhost:8080/api/v1/auth/login
Content-Type: application/json

{
  "email": "admin@danuri.local",
  "password": "password"
}

> {% client.global.set("access_token", response.body.data.accessToken); %}

### SR 생성
POST http://localhost:8080/api/v1/sr
Content-Type: application/json
Authorization: Bearer {{access_token}}

{
  "title": "테스트 서비스 요청",
  "description": "SR 생성 테스트입니다.",
  "category": "서비스 요청",
  "subCategory": "접근 권한",
  "projectId": "44444444-4444-4444-4444-444444444444"
}

> {% client.global.set("sr_id", response.body.data.id); %}

### SR 목록 조회
GET http://localhost:8080/api/v1/sr?page=0&size=10
Authorization: Bearer {{access_token}}

### SR 상세 조회
GET http://localhost:8080/api/v1/sr/{{sr_id}}
Authorization: Bearer {{access_token}}

### SR 상태 전환 (new → assigned)
PATCH http://localhost:8080/api/v1/sr/{{sr_id}}/status
Content-Type: application/json
Authorization: Bearer {{access_token}}

{
  "toStatus": "assigned",
  "reason": null
}

### SR 댓글 추가
POST http://localhost:8080/api/v1/sr/{{sr_id}}/comments
Content-Type: application/json
Authorization: Bearer {{access_token}}

{
  "content": "확인 후 처리 예정입니다."
}

### 위젯 SR 생성 (비인증)
POST http://localhost:8080/api/v1/sr
Content-Type: application/json

{
  "title": "위젯 테스트 요청",
  "description": "위젯에서 등록한 SR입니다.",
  "category": "문의",
  "projectId": "44444444-4444-4444-4444-444444444444",
  "widgetKey": "dev-widget-key-change-in-production",
  "sourceType": "widget"
}

### Swagger UI
GET http://localhost:8080/swagger-ui.html

### Health Check
GET http://localhost:8080/api/v1/portal/health
```

---

## 완료 보고서 작성

작업 완료 시 상위 디렉토리에 `AGENT_C_REPORT.md` 생성:

```markdown
# Agent C 완료 보고서
## 완료 일시:
## 작성한 테스트 파일 목록:
## 통합 테스트 실행 결과: (통과 N개 / 실패 N개 / Disabled N개)
## 커버리지 (측정 가능한 경우):
## 발견한 버그/이슈:
## Agent A 코드에서 발견한 문제:
## 다음 작업 제안 (PM에게):
```

---

## 주의 사항

1. **로직 수정 금지** — 테스트와 Swagger 어노테이션만 추가
2. **H2 호환성** — 통합 테스트는 `application-test.yml` (H2) 기준. PostgreSQL 전용 함수(gen_random_uuid 등) 주의
3. **상태 전환 테스트** — SrStatus.java의 실제 허용 맵을 읽고 작성 (하드코딩 금지)
4. **RiskMatrixTest.java** — Agent A가 RiskMatrix.java를 구현한 후 작성. 미구현 시 `@Disabled("Agent A RiskMatrix 구현 후 활성화")`로 마킹
5. **보고서 필수** — `AGENT_C_REPORT.md` 없으면 작업 미완료로 간주
