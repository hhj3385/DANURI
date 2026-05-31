# Agent A — Backend Fix & Phase 2 지시서

> **역할:** DANURI ITSM Backend 담당  
> **담당 PM:** 이 프로젝트의 PM이 감독함. 작업 완료 시 완료 보고 작성 필요.  
> **작업 디렉토리:** `c:\Users\az200\OneDrive\Desktop\danuri itsm\danuri-backend\`  
> **참조 문서:** `MASTER_SPEC.md` (상위 디렉토리)

---

## 필수 선행 작업: 현재 코드 파악

시작 전 아래 파일을 반드시 읽어라:
1. `MASTER_SPEC.md` — 전체 스펙 (특히 §3, §6, §7, §8, §10)
2. `src/main/java/io/danuri/itsm/config/SecurityConfig.java`
3. `src/main/java/io/danuri/itsm/auth/AuthService.java`
4. `src/main/resources/db/migration/V3__create_sr_ticket.sql`
5. `src/main/resources/docker-compose.yml` (루트에 있을 수도 있음)

---

## Task 1 — 즉시 수정 (버그 픽스)

### 1-A. SecurityConfig.java 수정

현재 문제:
```java
// 39번째 줄 근처 — 전체 API가 공개됨
.anyRequest().permitAll()
```

수정:
```java
.anyRequest().authenticated()
```

### 1-B. V6 마이그레이션 — Append-Only 트리거 추가

`src/main/resources/db/migration/V6__add_append_only_triggers.sql` 파일 생성:

```sql
-- ticket_status_log: INSERT-only enforcement
CREATE OR REPLACE FUNCTION prevent_status_log_mutation()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION 'ticket_status_log is append-only: UPDATE/DELETE not allowed';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_ticket_status_log_no_update
    BEFORE UPDATE ON ticket_status_log
    FOR EACH ROW
    EXECUTE FUNCTION prevent_status_log_mutation();

CREATE TRIGGER trg_ticket_status_log_no_delete
    BEFORE DELETE ON ticket_status_log
    FOR EACH ROW
    EXECUTE FUNCTION prevent_status_log_mutation();

-- ticket_comment: INSERT-only enforcement
CREATE OR REPLACE FUNCTION prevent_comment_mutation()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION 'ticket_comment is append-only: UPDATE/DELETE not allowed';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_ticket_comment_no_update
    BEFORE UPDATE ON ticket_comment
    FOR EACH ROW
    EXECUTE FUNCTION prevent_comment_mutation();

CREATE TRIGGER trg_ticket_comment_no_delete
    BEFORE DELETE ON ticket_comment
    FOR EACH ROW
    EXECUTE FUNCTION prevent_comment_mutation();
```

### 1-C. AuthService.java — DEFAULT_TENANT_ID 하드코딩 제거

AuthService.java에 있는 하드코딩된 UUID(DEFAULT_TENANT_ID)를:
- DB에서 첫 번째 테넌트를 조회하거나
- JWT 클레임의 tenantId를 사용하는 방식으로 교체

```java
// 예시 — 로그인 시 email로 user 조회 후 tenantId 사용
User user = userRepository.findByEmail(email)
    .orElseThrow(() -> new BusinessException("USER_NOT_FOUND", "사용자를 찾을 수 없습니다."));
TenantContext.set(user.getTenantId());
```

### 1-D. docker-compose.yml 완성

현재 postgres만 있음. 아래 서비스 추가:

```yaml
version: '3.9'
services:
  postgres:
    image: postgres:15-alpine
    ports:
      - "5432:5432"
    environment:
      POSTGRES_DB: ${POSTGRES_DB:-danuri}
      POSTGRES_USER: ${POSTGRES_USER:-danuri}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:-danuri}
    volumes:
      - pg_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U danuri"]
      interval: 10s
      timeout: 5s
      retries: 5

  minio:
    image: minio/minio:latest
    ports:
      - "9000:9000"
      - "9001:9001"
    environment:
      MINIO_ROOT_USER: ${MINIO_USER:-danuri}
      MINIO_ROOT_PASSWORD: ${MINIO_PASSWORD:-danuri123}
    volumes:
      - minio_data:/data
    command: server /data --console-address ":9001"

  ollama:
    image: ollama/ollama:latest
    ports:
      - "11434:11434"
    volumes:
      - ollama_models:/root/.ollama
    # GPU 없는 환경에서는 CPU 모드로 동작 (느림)

volumes:
  pg_data:
  minio_data:
  ollama_models:
```

`.env.example` 파일도 생성:
```
POSTGRES_DB=danuri
POSTGRES_USER=danuri
POSTGRES_PASSWORD=your-secure-password
MINIO_USER=danuri
MINIO_PASSWORD=your-secure-password
JWT_SECRET=your-minimum-32-char-secret-key-here!!
```

---

## Task 2 — Phase 2: 변경 관리 도메인 구현

Task 1 완료 후 진행.

### 2-A. V7 마이그레이션 — 변경 관리 스키마

`src/main/resources/db/migration/V7__create_change_management.sql`:

```sql
-- 롤백 체크리스트 템플릿
CREATE TABLE rollback_template (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id       UUID NOT NULL REFERENCES tenant(id),
    name            VARCHAR(200) NOT NULL,
    steps           JSONB NOT NULL DEFAULT '[]',  -- [{"order": 1, "step": "..."}, ...]
    is_mandatory    BOOLEAN NOT NULL DEFAULT false,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 변경 요청
CREATE TABLE change_request (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id           UUID NOT NULL REFERENCES tenant(id),
    project_id          UUID NOT NULL REFERENCES project(id),
    change_no           VARCHAR(30) NOT NULL UNIQUE,  -- CHG-2026-00001
    title               TEXT NOT NULL,
    description         TEXT NOT NULL,
    change_type         VARCHAR(100) NOT NULL,
    -- 이중 위험 평가 (MASTER_SPEC §3.2 핵심)
    impact_level        VARCHAR(10),   -- 'high' | 'medium' | 'low'
    urgency_level       VARCHAR(10),   -- 'high' | 'medium' | 'low'
    risk_routing        VARCHAR(10),   -- 'CAB' | 'ECAB' — 자동 계산, 수정 불가
    risk_override_by    UUID REFERENCES users(id),  -- Super Admin 오버라이드 시
    risk_override_reason TEXT,
    -- 일정
    planned_start_at    TIMESTAMPTZ,
    planned_end_at      TIMESTAMPTZ,
    -- 롤백
    rollback_plan       TEXT,
    rollback_template_id UUID REFERENCES rollback_template(id),
    -- 상태 (MASTER_SPEC §7.2)
    status              VARCHAR(30) NOT NULL DEFAULT 'plan',
    requester_id        UUID NOT NULL REFERENCES users(id),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_change_request_tenant ON change_request(tenant_id);
CREATE INDEX idx_change_request_project ON change_request(project_id);
CREATE INDEX idx_change_request_status ON change_request(status);

-- 변경 상태 이력 (append-only)
CREATE TABLE change_status_log (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    change_id       UUID NOT NULL REFERENCES change_request(id),
    from_status     VARCHAR(30),
    to_status       VARCHAR(30) NOT NULL,
    changed_by      UUID NOT NULL REFERENCES users(id),
    reason          TEXT,
    is_loopback     BOOLEAN NOT NULL DEFAULT false,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 변경 작업 로그 (append-only)
CREATE TABLE work_log (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    change_id   UUID NOT NULL REFERENCES change_request(id),
    author_id   UUID NOT NULL REFERENCES users(id),
    content     TEXT NOT NULL,
    log_type    VARCHAR(20) NOT NULL DEFAULT 'work',  -- 'work' | 'test' | 'deploy' | 'rollback'
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- CAB 세션 (승인 요청)
CREATE TABLE cab_session (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    change_id       UUID NOT NULL REFERENCES change_request(id),
    board_type      VARCHAR(10) NOT NULL,  -- 'CAB' | 'ECAB'
    status          VARCHAR(20) NOT NULL DEFAULT 'pending',  -- 'pending' | 'approved' | 'rejected'
    decided_at      TIMESTAMPTZ,
    decided_by      UUID REFERENCES users(id),
    decision_reason TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Sequence for CHG numbers
CREATE SEQUENCE change_request_seq START 1;

-- Append-only triggers
CREATE OR REPLACE FUNCTION prevent_change_log_mutation()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION '% is append-only', TG_TABLE_NAME;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_change_status_log_no_update
    BEFORE UPDATE ON change_status_log FOR EACH ROW
    EXECUTE FUNCTION prevent_change_log_mutation();
CREATE TRIGGER trg_change_status_log_no_delete
    BEFORE DELETE ON change_status_log FOR EACH ROW
    EXECUTE FUNCTION prevent_change_log_mutation();

CREATE TRIGGER trg_work_log_no_update
    BEFORE UPDATE ON work_log FOR EACH ROW
    EXECUTE FUNCTION prevent_change_log_mutation();
CREATE TRIGGER trg_work_log_no_delete
    BEFORE DELETE ON work_log FOR EACH ROW
    EXECUTE FUNCTION prevent_change_log_mutation();
```

### 2-B. 이중 위험 평가 매트릭스 (MASTER_SPEC §3.2 핵심)

`src/main/java/io/danuri/itsm/change/RiskMatrix.java` 생성:

```java
public enum RiskMatrix {;

    // MASTER_SPEC §3.2 매트릭스
    // 행: Impact(영향도), 열: Urgency(긴급도)
    private static final String[][] ROUTING = {
        // HIGH urgency | MEDIUM urgency | LOW urgency
        { "ECAB", "ECAB", "CAB"  },  // HIGH impact
        { "ECAB", "CAB",  "CAB"  },  // MEDIUM impact
        { "CAB",  "CAB",  "CAB"  },  // LOW impact
    };

    public static String compute(String impact, String urgency) {
        int i = levelIndex(impact);
        int j = levelIndex(urgency);
        return ROUTING[i][j];
    }

    private static int levelIndex(String level) {
        return switch (level.toLowerCase()) {
            case "high"   -> 0;
            case "medium" -> 1;
            case "low"    -> 2;
            default -> throw new IllegalArgumentException("Invalid level: " + level);
        };
    }
}
```

### 2-C. 변경 요청 상태 머신 (MASTER_SPEC §7.2)

`src/main/java/io/danuri/itsm/change/ChgStatus.java`:

```java
public enum ChgStatus {
    PLAN, RISK_ASSESS, CAB_PENDING, ECAB_PENDING, REPLAN,
    APPROVED, IN_WORK, IN_TEST, REWORK, DEPLOYING, CLOSED, CANCELLED;

    private static final Map<ChgStatus, Set<ChgStatus>> TRANSITIONS = Map.of(
        PLAN,         EnumSet.of(RISK_ASSESS, CANCELLED),
        RISK_ASSESS,  EnumSet.of(CAB_PENDING, ECAB_PENDING, REPLAN),
        CAB_PENDING,  EnumSet.of(APPROVED, REPLAN),
        ECAB_PENDING, EnumSet.of(APPROVED, REPLAN),
        REPLAN,       EnumSet.of(RISK_ASSESS, CANCELLED),
        APPROVED,     EnumSet.of(IN_WORK),
        IN_WORK,      EnumSet.of(IN_TEST),
        IN_TEST,      EnumSet.of(DEPLOYING, REWORK),
        REWORK,       EnumSet.of(IN_TEST),
        DEPLOYING,    EnumSet.of(CLOSED),
        CLOSED,       EnumSet.of(),
        CANCELLED,    EnumSet.of()
    );

    public void validateTransition(ChgStatus to) {
        if (!TRANSITIONS.getOrDefault(this, EnumSet.noneOf(ChgStatus.class)).contains(to)) {
            throw new BusinessException("INVALID_CHG_TRANSITION",
                String.format("변경 상태 전환 불가: %s → %s", this, to));
        }
    }

    // 루프백 여부 (MASTER_SPEC §3.3)
    public boolean isLoopback(ChgStatus to) {
        return to == REPLAN || to == REWORK;
    }
}
```

### 2-D. ChangeController 구현

`src/main/java/io/danuri/itsm/change/ChangeController.java`:

```
엔드포인트 목록 (MASTER_SPEC §10.2):

GET    /api/v1/changes              — 목록 (status, projectId 필터)
POST   /api/v1/changes              — 변경 계획 생성
GET    /api/v1/changes/{id}         — 상세 + 상태이력 + 작업로그
PATCH  /api/v1/changes/{id}/risk    — 위험도 평가 저장 (impact, urgency → risk_routing 자동 계산)
POST   /api/v1/changes/{id}/cab-submit  — CAB/ECAB 제출
POST   /api/v1/changes/{id}/approve — 승인 (Approver 전용)
POST   /api/v1/changes/{id}/reject  — 거절 + 루프백 + 사유 필수
POST   /api/v1/changes/{id}/work-log — 작업 로그 추가
POST   /api/v1/changes/{id}/test-result — 테스트 결과 기록
PATCH  /api/v1/changes/{id}/close   — 종결
```

**비즈니스 규칙:**
- `PATCH /risk`: risk_routing은 항상 RiskMatrix.compute()로 자동 계산. 요청 바디에서 risk_routing 무시.
- `POST /reject`: reason 필수. isLoopback=true로 change_status_log에 기록.
- `POST /work-log`: work_log INSERT만 허용. DELETE/UPDATE 엔드포인트 없음.
- `POST /approve`: 현재 사용자가 project의 `approver` 역할인지 확인.

---

## 완료 보고서 작성 규칙

작업 완료 시 상위 디렉토리에 `AGENT_A_REPORT.md` 파일 생성:

```markdown
# Agent A 완료 보고서
## 완료 일시: {날짜}
## Task 1 완료 항목: [수정한 파일 목록]
## Task 2 완료 항목: [구현한 파일 목록]
## 빌드 상태: [성공/실패/미확인]
## 잔여 이슈: [있으면 기술]
## 다음 작업 제안: [PM에게 건의]
```

---

## 주의 사항

1. MASTER_SPEC.md를 항상 기준으로 삼을 것
2. `risk_routing` 필드는 절대 직접 수정 불가 — RiskMatrix.compute()만 사용
3. 루프백(REPLAN, REWORK) 시 reason 필수 → 누락 시 BusinessException
4. 모든 상태 변경은 change_status_log에 INSERT (UPDATE 절대 금지)
5. 작업 완료 후 반드시 `AGENT_A_REPORT.md` 작성
