# Agent A — Phase 2 수정 지시서 (2차)

> **역할:** DANURI ITSM Backend 담당  
> **PM 검토 결과:** AGENT_A_REPORT.md 기반 잔여 이슈 수정 + Phase 3 신규 구현  
> **작업 디렉토리:** `c:\Users\az200\OneDrive\Desktop\danuri itsm\danuri-backend\`

---

## 우선순위 1 — 버그 수정 (즉시)

### 1-A. RiskAssessRequest 입력값 검증 강화

`src/main/java/io/danuri/itsm/change/dto/RiskAssessRequest.java` 수정:

```java
package io.danuri.itsm.change.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.Data;

@Data
public class RiskAssessRequest {

    @NotBlank
    @Pattern(regexp = "high|medium|low", message = "impactLevel은 high, medium, low 중 하나여야 합니다.")
    private String impactLevel;

    @NotBlank
    @Pattern(regexp = "high|medium|low", message = "urgencyLevel은 high, medium, low 중 하나여야 합니다.")
    private String urgencyLevel;
}
```

### 1-B. ChangeResponse에 CabSession 목록 추가

`src/main/java/io/danuri/itsm/change/dto/ChangeResponse.java` 수정:

1. 클래스에 `cabSessions` 필드 추가:
```java
private List<CabSessionItem> cabSessions;
```

2. `CabSessionItem` inner class 추가:
```java
@Data
@Builder
public static class CabSessionItem {
    private UUID id;
    private String boardType;
    private String status;
    private Instant decidedAt;
    private UUID decidedBy;
    private String decisionReason;
    private Instant createdAt;

    public static CabSessionItem from(CabSession s) {
        return CabSessionItem.builder()
                .id(s.getId())
                .boardType(s.getBoardType())
                .status(s.getStatus())
                .decidedAt(s.getDecidedAt())
                .decidedBy(s.getDecidedBy())
                .decisionReason(s.getDecisionReason())
                .createdAt(s.getCreatedAt())
                .build();
    }
}
```

3. `ChangeService.getDetail()` 에 CabSession 목록 추가:
```java
response.setCabSessions(cabSessionRepository.findByChangeIdOrderByCreatedAtDesc(changeId).stream()
        .map(ChangeResponse.CabSessionItem::from)
        .toList());
```

### 1-C. GlobalExceptionHandler에 IllegalArgumentException 핸들러 추가

`GlobalExceptionHandler.java`를 읽고 아래 핸들러가 없으면 추가:

```java
@ExceptionHandler(IllegalArgumentException.class)
public ResponseEntity<ApiResponse<Void>> handleIllegalArgument(IllegalArgumentException ex) {
    return ResponseEntity.badRequest()
            .body(ApiResponse.error("INVALID_ARGUMENT", ex.getMessage()));
}
```

---

## 우선순위 2 — Phase 3: SR 카테고리 검증

### 2-A. SrTicketService에 카테고리 검증 추가

`SrTicketService.create()` 메서드 안, ticket.setCategory() 전에 추가:

```java
// MASTER_SPEC Decision 2: SR에서 '변경' 카테고리 금지
private static final Set<String> FORBIDDEN_SR_CATEGORIES = Set.of("변경", "change");

// create() 메서드 내부에서:
if (FORBIDDEN_SR_CATEGORIES.contains(request.getCategory().toLowerCase()) ||
    "변경".equals(request.getCategory())) {
    throw BusinessException.badRequest("INVALID_SR_CATEGORY",
        "'변경'은 SR 카테고리로 사용할 수 없습니다. 변경 관리는 /api/v1/changes를 사용하세요.");
}
```

---

## 우선순위 3 — Phase 3: SLA 추적 필드 추가

### 3-A. V8 마이그레이션 — SLA 기한 필드

`src/main/resources/db/migration/V8__add_sla_due_at.sql` 생성:

```sql
-- SR 티켓에 SLA 기한 추가
ALTER TABLE sr_ticket ADD COLUMN IF NOT EXISTS due_at TIMESTAMPTZ;
ALTER TABLE sr_ticket ADD COLUMN IF NOT EXISTS sla_breached BOOLEAN NOT NULL DEFAULT false;

-- SLA 정책 테이블
CREATE TABLE IF NOT EXISTS sla_policy (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id   UUID NOT NULL REFERENCES tenant(id),
    category    VARCHAR(100) NOT NULL,
    priority    VARCHAR(10) NOT NULL,
    resolution_hours INT NOT NULL,  -- 처리 SLA (시간)
    response_hours   INT NOT NULL,  -- 응답 SLA (시간)
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (tenant_id, category, priority)
);

CREATE INDEX idx_sla_policy_tenant ON sla_policy(tenant_id);

-- 기본 SLA 정책 시드
INSERT INTO sla_policy (id, tenant_id, category, priority, resolution_hours, response_hours)
SELECT gen_random_uuid(), t.id, cat.category, pri.priority, pri.resolution_hours, pri.response_hours
FROM tenant t
CROSS JOIN (VALUES
    ('장애'), ('서비스 요청'), ('문의'), ('점검'), ('보안')
) AS cat(category)
CROSS JOIN (VALUES
    ('high', 4, 1),
    ('medium', 24, 4),
    ('low', 72, 8)
) AS pri(priority, resolution_hours, response_hours)
ON CONFLICT DO NOTHING;
```

### 3-B. SrTicket 엔티티에 due_at 필드 추가

`SrTicket.java`를 읽고 아래 필드를 추가:

```java
@Column(name = "due_at")
private Instant dueAt;

@Column(name = "sla_breached", nullable = false)
private boolean slaBreached;
```

### 3-C. SrResponse에 due_at, sla_breached 필드 추가

`SrResponse.java`에 추가 후 `from()` 메서드에도 반영.

---

## 우선순위 4 — Phase 3: 포털 위젯 CORS 허용

### 4-A. WebConfig.java 수정

`WebConfig.java`를 읽고 현재 CORS 설정을 확인한 후:
- `/api/v1/portal/**` 경로는 모든 Origin 허용 (위젯 임베딩 지원)
- `/api/v1/sr` POST는 widgetKey 헤더가 있을 경우 모든 Origin 허용
- 나머지 API는 설정된 허용 도메인만

수정 예시:
```java
@Override
public void addCorsMappings(CorsRegistry registry) {
    registry.addMapping("/api/v1/portal/**")
            .allowedOrigins("*")
            .allowedMethods("GET", "POST", "OPTIONS");
    registry.addMapping("/api/v1/auth/**")
            .allowedOrigins("*")
            .allowedMethods("POST", "OPTIONS");
    registry.addMapping("/api/v1/**")
            .allowedOriginPatterns("http://localhost:*", "${app.cors.allowed-origins:}")
            .allowedMethods("GET", "POST", "PATCH", "DELETE", "OPTIONS")
            .allowCredentials(true);
}
```

---

## 완료 보고서 작성 규칙

작업 완료 시 상위 디렉토리에 `AGENT_A_REPORT_2.md` 파일 생성:

```markdown
# Agent A 2차 완료 보고서
## 완료 일시: {날짜}
## 수정 항목: [수정한 파일 목록]
## 신규 구현 항목: [구현한 파일 목록]
## 빌드 상태: [성공/실패/미확인]
## 잔여 이슈: [있으면 기술]
```

---

## 주의 사항

1. 파일 수정 전 반드시 Read 툴로 현재 내용 확인 후 수정
2. `RiskAssessRequest`의 @Pattern은 소문자(high/medium/low) 기준 — 대소문자 무관하게 처리되도록 ChangeService.assessRisk()에서 `toLowerCase()` 적용 여부 확인
3. GlobalExceptionHandler에 이미 핸들러가 있으면 중복 추가 금지
4. V8 마이그레이션은 `IF NOT EXISTS` 사용 (멱등성 보장)
