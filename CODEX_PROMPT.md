# Codex 작업 지시서 — DANURI ITSM Backend (Phase 1)

> 이 파일을 Codex CLI에 그대로 붙여넣거나 `codex < CODEX_PROMPT.md` 형태로 실행.
> 작업 디렉토리: `c:\Users\az200\OneDrive\Desktop\danuri itsm\`

---

## 작업 목표

`danuri-backend/` 디렉토리에 Spring Boot 3.x 백엔드를 생성하라.
Phase 1 범위: 인증(JWT) + SR 티켓 CRUD + 프로젝트/테넌트 기본 API + Flyway DB 마이그레이션.

명세 기준 파일: `MASTER_SPEC.md` (같은 디렉토리에 있음. 반드시 읽고 시작할 것.)

---

## 생성할 디렉토리 구조

```
danuri-backend/
├── pom.xml
├── src/
│   ├── main/
│   │   ├── java/io/danuri/itsm/
│   │   │   ├── DanuriApplication.java
│   │   │   ├── config/
│   │   │   │   ├── SecurityConfig.java
│   │   │   │   ├── JwtConfig.java
│   │   │   │   └── WebConfig.java          ← CORS 설정
│   │   │   ├── auth/
│   │   │   │   ├── AuthController.java
│   │   │   │   ├── AuthService.java
│   │   │   │   ├── JwtProvider.java
│   │   │   │   └── dto/
│   │   │   │       ├── LoginRequest.java
│   │   │   │       ├── LoginResponse.java
│   │   │   │       └── RefreshRequest.java
│   │   │   ├── user/
│   │   │   │   ├── User.java               ← JPA Entity
│   │   │   │   ├── UserRepository.java
│   │   │   │   ├── UserController.java
│   │   │   │   └── UserService.java
│   │   │   ├── tenant/
│   │   │   │   ├── Tenant.java
│   │   │   │   ├── TenantRepository.java
│   │   │   │   └── TenantService.java
│   │   │   ├── project/
│   │   │   │   ├── Project.java
│   │   │   │   ├── ProjectRepository.java
│   │   │   │   ├── ProjectController.java
│   │   │   │   └── ProjectService.java
│   │   │   ├── sr/
│   │   │   │   ├── SrTicket.java
│   │   │   │   ├── SrTicketRepository.java
│   │   │   │   ├── SrTicketController.java
│   │   │   │   ├── SrTicketService.java
│   │   │   │   ├── SrStatusLog.java
│   │   │   │   └── dto/
│   │   │   │       ├── SrCreateRequest.java
│   │   │   │       ├── SrStatusChangeRequest.java
│   │   │   │       └── SrResponse.java
│   │   │   ├── audit/
│   │   │   │   ├── AuditLog.java
│   │   │   │   ├── AuditLogRepository.java
│   │   │   │   └── AuditService.java       ← AOP로 자동 기록
│   │   │   └── common/
│   │   │       ├── ApiResponse.java        ← 공통 응답 래퍼
│   │   │       ├── PageResponse.java
│   │   │       └── exception/
│   │   │           ├── GlobalExceptionHandler.java
│   │   │           └── BusinessException.java
│   │   └── resources/
│   │       ├── application.yml
│   │       ├── application-saas.yml
│   │       ├── application-onpremise.yml
│   │       └── db/migration/
│   │           ├── V1__create_tenant_and_user.sql
│   │           ├── V2__create_project.sql
│   │           ├── V3__create_sr_ticket.sql
│   │           └── V4__create_audit_log.sql
│   └── test/
│       └── java/io/danuri/itsm/
│           ├── auth/AuthControllerTest.java
│           └── sr/SrTicketServiceTest.java
```

---

## pom.xml 의존성

```xml
<!-- Spring Boot Parent: 3.3.x -->
<dependencies>
  spring-boot-starter-web
  spring-boot-starter-data-jpa
  spring-boot-starter-security
  spring-boot-starter-validation
  spring-boot-starter-aop          <!-- AuditLog AOP용 -->
  flyway-core
  flyway-database-postgresql
  postgresql (runtime)
  jjwt-api:0.12.6
  jjwt-impl:0.12.6
  jjwt-jackson:0.12.6
  lombok
  spring-boot-starter-test
</dependencies>
```

---

## application.yml (공통)

```yaml
spring:
  profiles:
    active: ${SPRING_PROFILES_ACTIVE:onpremise}
  datasource:
    url: ${DB_URL:jdbc:postgresql://localhost:5432/danuri}
    username: ${DB_USER:danuri}
    password: ${DB_PASS:danuri}
  jpa:
    hibernate:
      ddl-auto: validate          # Flyway가 관리하므로 validate
    show-sql: false
    open-in-view: false
  flyway:
    enabled: true
    locations: classpath:db/migration

jwt:
  secret: ${JWT_SECRET:change-me-in-production-min-32-chars!!}
  access-expiry-ms: 900000        # 15분
  refresh-expiry-ms: 604800000    # 7일

server:
  port: 8080
```

---

## Flyway SQL 마이그레이션

### V1__create_tenant_and_user.sql

MASTER_SPEC.md 섹션 6.2의 `tenant`와 `user` 테이블 DDL을 그대로 구현.
추가 사항:
- `user` 테이블명은 PostgreSQL 예약어 충돌 방지를 위해 `"user"` 또는 `users`로 사용
- 인덱스: `users(email, tenant_id)`, `users(tenant_id)`

### V2__create_project.sql

`project`, `project_member`, `sla_policy`, `widget_key` 테이블.
`widget_key`는 project 테이블 컬럼으로 통합 가능.

### V3__create_sr_ticket.sql

`sr_ticket`, `ticket_status_log`, `ticket_comment`, `ticket_attachment` 테이블.

**데이터 불변성 트리거 필수 구현:**
```sql
-- sr_ticket의 title, description, category는 INSERT 후 UPDATE 금지
CREATE OR REPLACE FUNCTION prevent_sr_ticket_update()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.title != NEW.title OR
     OLD.description != NEW.description OR
     OLD.category != NEW.category THEN
    RAISE EXCEPTION 'SR ticket immutable fields cannot be modified';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_sr_ticket_immutable
  BEFORE UPDATE ON sr_ticket
  FOR EACH ROW EXECUTE FUNCTION prevent_sr_ticket_update();
```

### V4__create_audit_log.sql

`audit_log` 테이블. INSERT 전용 — UPDATE/DELETE 트리거로 차단.

---

## API 구현 명세

### AuthController — POST /api/v1/auth/login

**Request:**
```json
{ "email": "admin@danuri.local", "password": "..." }
```

**Response:**
```json
{
  "data": {
    "accessToken": "eyJ...",
    "refreshToken": "eyJ...",
    "expiresIn": 900,
    "user": {
      "id": "uuid",
      "email": "admin@danuri.local",
      "displayName": "관리자",
      "globalRole": "internal",
      "tenantId": "uuid"
    }
  }
}
```

- bcrypt 비밀번호 검증
- Access Token에 `userId`, `tenantId`, `globalRole` claim 포함
- 로그인 성공/실패 모두 AuditLog 기록

### AuthController — POST /api/v1/auth/refresh

Refresh Token 검증 → 새 Access Token 발급.

### SrTicketController

```
GET    /api/v1/sr
  Query params: page(default 0), size(default 20), status, category, handlerId
  Response: PageResponse<SrResponse>

POST   /api/v1/sr
  Body: SrCreateRequest { title, description, category, subCategory, projectId, sourceType }
  → ticket_no 자동 생성: SR-{YYYY}-{5자리 시퀀스}
  → status = 'new'로 저장
  → AuditLog 기록

GET    /api/v1/sr/{id}
  Response: SrResponse (상세 + 상태 이력 + 댓글 포함)

PATCH  /api/v1/sr/{id}/status
  Body: SrStatusChangeRequest { toStatus, reason }
  → 허용된 전환만 처리 (상태 머신 MASTER_SPEC.md 7.1 참조)
  → ticket_status_log INSERT
  → AuditLog 기록

POST   /api/v1/sr/{id}/comments
  Body: { content }
  → ticket_comment INSERT (Append-only, 삭제 불가)
```

### 공통 응답 포맷

모든 응답은 아래 포맷:
```json
{
  "data": { ... },
  "meta": { "timestamp": "2026-05-21T10:00:00Z", "requestId": "uuid" },
  "error": null
}
```

오류 시:
```json
{
  "data": null,
  "meta": { "timestamp": "...", "requestId": "..." },
  "error": { "code": "TICKET_NOT_FOUND", "message": "SR 티켓을 찾을 수 없습니다." }
}
```

---

## SR 상태 전환 규칙 (SrTicketService에 구현)

MASTER_SPEC.md 7.1의 상태 머신 기준:

```java
// 허용된 전환 맵 (from → allowed to[])
Map.of(
  "new",         List.of("assigned", "error"),
  "assigned",    List.of("in_progress", "reassign", "error"),
  "in_progress", List.of("resolved", "reassign", "error"),
  "reassign",    List.of("in_progress", "error"),
  "resolved",    List.of("closed"),
  "error",       List.of("new", "assigned"),
  "ai_pending",  List.of("new", "unclassified"),
  "unclassified",List.of("new", "assigned")
)
// closed → 전환 불가 (최종 상태)
```

---

## SecurityConfig 규칙

```
permitAll:
  POST /api/v1/auth/login
  POST /api/v1/auth/refresh
  POST /api/v1/sr  (위젯에서 익명 SR 등록 허용, projectId + widgetKey로 인증)
  GET  /api/v1/portal/**  (사용자 포털 공개 API)

authenticated:
  나머지 모든 /api/v1/** 엔드포인트
```

---

## CORS 설정

```java
// WebConfig.java
allowedOrigins: ${CORS_ALLOWED_ORIGINS:http://localhost:5173,http://localhost:3000}
allowedMethods: GET, POST, PATCH, DELETE, OPTIONS
allowedHeaders: *
allowCredentials: true
```

---

## application-onpremise.yml

```yaml
ai:
  layer2:
    provider: ollama
    base-url: ${OLLAMA_URL:http://localhost:11434}
    model: ${OLLAMA_MODEL:mistral:7b}
    timeout-ms: 10000
    enabled: ${AI_ENABLED:false}   # Phase 1에서는 false로 시작
```

## application-saas.yml

```yaml
ai:
  layer2:
    provider: openai-compatible
    base-url: ${AI_API_BASE_URL:}
    api-key: ${AI_API_KEY:}
    model: ${AI_MODEL_NAME:gpt-4o-mini}
    timeout-ms: 15000
    enabled: ${AI_ENABLED:false}
```

---

## 테스트 작성 기준

`AuthControllerTest.java`:
- 정상 로그인 → 200 + accessToken
- 잘못된 비밀번호 → 401
- Refresh 토큰 갱신 → 200 + 새 accessToken

`SrTicketServiceTest.java`:
- SR 생성 → ticket_no 자동 생성 확인
- 허용되지 않은 상태 전환 → BusinessException
- closed 상태에서 전환 시도 → BusinessException
- title 수정 시도 → DB 트리거 오류 (Integration Test)

---

## 최종 확인 사항

1. `mvn clean package -DskipTests` 빌드 성공 확인
2. `docker-compose up`으로 PostgreSQL 기동 후 Flyway 마이그레이션 성공 확인
3. Swagger UI: `http://localhost:8080/swagger-ui.html` 접근 확인
   - `springdoc-openapi-starter-webmvc-ui:2.x` 의존성 추가 필요
4. 로그인 → Access Token → SR 생성 → SR 목록 조회 E2E 흐름 동작 확인

---

## 주의 사항

- `User` 엔티티에 `@JsonIgnore` 또는 DTO 분리로 `passwordHash` 응답 노출 방지
- 모든 UUID는 `gen_random_uuid()` (PostgreSQL) / `UUID.randomUUID()` (Java) 사용
- `AuditLog`는 DELETE/UPDATE 불가 — Service 레이어에서 delete 메서드 미구현
- 테넌트 격리: 모든 쿼리에 `tenantId` 조건 필수 (SaaS 멀티테넌시 대비)
- `@Transactional` 범위 명확히 — Service 레이어에만 적용
