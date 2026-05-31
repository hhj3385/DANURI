# Agent C — 2차 지시서 (QA / 테스트 / 문서)

> **역할:** DANURI ITSM QA · 테스트 담당  
> **PM 평가:** AGENT_C_REPORT.md 검토 완료. Task 1~4 양호 승인. 아래 잔여 이슈 + Phase 2 신규 작업 진행.  
> **작업 디렉토리:** `c:\Users\az200\OneDrive\Desktop\danuri itsm\danuri-backend\`

---

## 우선순위 1 — Disabled 테스트 활성화 (Agent A Task 2-A 완료 후)

`SrTicketIntegrationTest.java`에서 `@Disabled` 처리된 아래 테스트를 활성화:

```java
// @Disabled("SR category validation not yet implemented — enable after Agent A Task 2-A")
@Test
void createSr_invalidCategory_returns400() { ... }
```

Agent A가 `AGENT_A_PROMPT_2.md` 우선순위 2-A 작업(SrTicketService 카테고리 검증)을 완료하면 `@Disabled` 어노테이션을 제거하고, 테스트 기대값이 실제 오류 코드(`INVALID_SR_CATEGORY`)와 일치하는지 확인:

```java
.jsonPath("$.error.code").isEqualTo("INVALID_SR_CATEGORY")
```

---

## 우선순위 2 — Change 도메인 통합 테스트

`src/test/java/io/danuri/itsm/change/ChangeIntegrationTest.java` 신규 생성:

아래 시나리오 구현 (MASTER_SPEC §7.2 전체 흐름):

```java
@SpringBootTest(webEnvironment = WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
class ChangeIntegrationTest extends IntegrationTestSupport {

    // 시나리오 1: 변경 계획 생성
    @Test
    void createChange_success_returnsPlanStatus()

    // 시나리오 2: 위험도 평가 — risk_routing 자동 계산
    @Test
    void assessRisk_highImpactHighUrgency_routesEcab()
    
    @Test
    void assessRisk_lowImpactLowUrgency_routesCab()

    // 시나리오 3: risk_routing 필드가 요청 바디에서 무시되는지 확인
    // PATCH /risk 요청에 riskRouting: "CAB"를 명시해도 ECAB이 나와야 함
    @Test
    void assessRisk_clientCannotOverrideRouting()

    // 시나리오 4: CAB 제출 → 승인 전체 흐름
    @Test
    void fullFlow_plan_risk_cabSubmit_approve_close()

    // 시나리오 5: 거절 시 reason 필수
    @Test
    void reject_withoutReason_returns400()

    // 시나리오 6: 거절 후 REPLAN → isLoopback=true 확인
    @Test
    void reject_logsLoopbackTrue_inStatusLog()

    // 시나리오 7: work_log는 INSERT만 허용 (DELETE 엔드포인트 없음)
    @Test
    void workLog_noDeleteEndpoint_returns405OrNotFound()

    // 시나리오 8: 승인되지 않은 상태에서 CAB 제출 시도
    @Test
    void cabSubmit_withoutRiskAssess_returns400()
}
```

**구현 가이드:**
- `IntegrationTestSupport` 상속 (기존 TENANT_ID, PROJECT_ID 재사용)
- 요청 실행은 `WebTestClient` 또는 `TestRestTemplate` 사용
- 각 테스트 독립 실행 가능 — `@BeforeEach`에서 새 변경 요청 생성
- H2 테스트 프로파일에서 Change 테이블도 Hibernate DDL 자동 생성 확인

---

## 우선순위 3 — ChgStatus 전환 단위 테스트

`src/test/java/io/danuri/itsm/change/ChgStatusTest.java` 신규 생성:

```java
class ChgStatusTest {

    @ParameterizedTest
    @CsvSource({
        "PLAN, RISK_ASSESS",
        "PLAN, CANCELLED",
        "RISK_ASSESS, CAB_PENDING",
        "RISK_ASSESS, ECAB_PENDING",
        "RISK_ASSESS, REPLAN",
        "CAB_PENDING, APPROVED",
        "CAB_PENDING, REPLAN",
        "ECAB_PENDING, APPROVED",
        "ECAB_PENDING, REPLAN",
        "REPLAN, RISK_ASSESS",
        "REPLAN, CANCELLED",
        "APPROVED, IN_WORK",
        "IN_WORK, IN_TEST",
        "IN_TEST, DEPLOYING",
        "IN_TEST, REWORK",
        "REWORK, IN_TEST",
        "DEPLOYING, CLOSED"
    })
    void allowedTransitions_noException(String from, String to)

    @ParameterizedTest
    @CsvSource({
        "PLAN, APPROVED",
        "PLAN, CLOSED",
        "CLOSED, PLAN",
        "CANCELLED, RISK_ASSESS",
        "APPROVED, CLOSED",
        "IN_TEST, IN_WORK",
        "DEPLOYING, REWORK"
    })
    void disallowedTransitions_throwBusinessException(String from, String to)

    @ParameterizedTest
    @CsvSource({
        "CAB_PENDING, REPLAN, true",
        "ECAB_PENDING, REPLAN, true",
        "IN_TEST, REWORK, true",
        "CAB_PENDING, APPROVED, false",
        "IN_TEST, DEPLOYING, false"
    })
    void isLoopback_returnsCorrectValue(String from, String to, boolean expected)
}
```

---

## 우선순위 4 — HTTP 응답 코드 표준화 확인

보고서에서 SR 생성/댓글이 200 반환 (201 기대). 이 항목은 **테스트를 고치지 말고**, 대신 아래 메모를 `AGENT_C_REPORT_2.md`에 기록:

> `SrTicketController.create()`와 `addComment()`는 현재 `@PostMapping` + `ApiResponse.ok()` 조합으로 HTTP 200 반환.  
> REST 규약상 POST 생성은 201이 정확. Agent A에게 ResponseEntity<> 래핑 요청 예정.  
> 현재 테스트는 실제 동작 기준(200) 유지.

---

## 우선순위 5 — HTTP 파일 업데이트 (`http/api-test.http`)

`danuri-backend/http/api-test.http`에 변경 관리 API 테스트 블록 추가:

```http
### 변경 관리 — 계획 생성
POST {{baseUrl}}/changes
Authorization: Bearer {{adminToken}}
Content-Type: application/json

{
  "projectId": "{{projectId}}",
  "title": "결제 API 인증서 갱신",
  "description": "결제 게이트웨이 TLS 인증서 만료 전 갱신. 서비스 중단 예상 없음.",
  "changeType": "표준 변경",
  "rollbackPlan": "이전 인증서 즉시 복구 (백업 보관)"
}

### 변경 관리 — 위험도 평가
PATCH {{baseUrl}}/changes/{{changeId}}/risk
Authorization: Bearer {{adminToken}}
Content-Type: application/json

{
  "impactLevel": "low",
  "urgencyLevel": "medium"
}

### 변경 관리 — CAB 제출
POST {{baseUrl}}/changes/{{changeId}}/cab-submit
Authorization: Bearer {{adminToken}}

### 변경 관리 — 승인
POST {{baseUrl}}/changes/{{changeId}}/approve
Authorization: Bearer {{adminToken}}
Content-Type: application/json

{}

### 변경 관리 — 거절 (사유 필수)
POST {{baseUrl}}/changes/{{changeId}}/reject
Authorization: Bearer {{adminToken}}
Content-Type: application/json

{
  "reason": "롤백 계획이 불충분합니다. 재수립 후 재제출 바랍니다."
}

### 변경 관리 — 작업 로그
POST {{baseUrl}}/changes/{{changeId}}/work-log
Authorization: Bearer {{adminToken}}
Content-Type: application/json

{
  "content": "인증서 교체 완료. 서비스 응답 정상 확인.",
  "logType": "work"
}

### 변경 관리 — 종결
PATCH {{baseUrl}}/changes/{{changeId}}/close
Authorization: Bearer {{adminToken}}
```

---

## 완료 보고서 규칙

`AGENT_C_REPORT_2.md` 파일 생성:

```markdown
# Agent C 2차 완료 보고서
## 완료 일시: {날짜}
## 신규 테스트 파일: [목록]
## 테스트 수: 총 {N}건 (이번 추가분)
## Disabled 활성화: [조건 충족 여부]
## 잔여 이슈: [있으면 기술]
```

---

## 주의 사항

1. `@Transactional` 사용 금지 — 트리거 검증 테스트에서 롤백 시 트리거 발동 안 됨
2. Change 통합 테스트에서 `TenantContext.setTenantId()` + `setUserId()` 반드시 설정
3. `ChgStatusTest`는 순수 단위 테스트 — Spring Context 로딩 불필요
4. H2에서 Change 테이블이 없으면 `schema-h2-triggers.sql`에 테이블 DDL 추가 필요
