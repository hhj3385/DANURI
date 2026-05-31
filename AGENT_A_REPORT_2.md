# Agent A 2차 완료 보고서

## 완료 일시: 2026-05-22

---

## 수정 항목

| 우선순위 | 파일 | 변경 내용 |
|---|---|---|
| **1-A** | `change/dto/RiskAssessRequest.java` | `impactLevel`, `urgencyLevel`에 `@Pattern(regexp = "high\|medium\|low")` 추가 — 입력값 검증 강화 |
| **1-B** | `change/dto/ChangeResponse.java` | `cabSessions` 필드 + `CabSessionItem` inner class 추가 |
| **1-B** | `change/ChangeService.java` | `getDetail()`에 CAB 세션 목록 로딩 추가 |
| **1-C** | `common/exception/GlobalExceptionHandler.java` | `IllegalArgumentException` 핸들러 추가 (`ApiResponse.fail()` 사용) |
| **2-A** | `sr/SrTicketService.java` | `FORBIDDEN_SR_CATEGORIES = Set.of("변경", "change")` 상수 추가, `create()` 내 카테고리 검증 추가 |
| **4-A** | `config/WebConfig.java` | CORS 경로 분리: `/portal/**`, `/auth/**`, `/sr` POST → 전체 허용, `/api/v1/**` → 설정 도메인만 |

---

## 신규 구현 항목

| 파일 | 내용 |
|---|---|
| `db/migration/V8__add_sla_tracking.sql` | `sr_ticket.sla_breached` 컬럼 추가 + `sla_category_policy` 테이블 생성 + 기본 시드 데이터 |
| `sr/SrTicket.java` | `slaBreached` 필드 추가 |
| `sr/dto/SrResponse.java` | `dueAt`, `slaBreached` 필드 추가 및 `from()` 반영 |

---

## 주요 결정 사항

### CORS 설계
- `/api/v1/portal/**`, `/api/v1/auth/**`, `/api/v1/sr` (POST): `allowedOrigins("*")` — 위젯 임베딩 및 외부 포털 지원
- `/api/v1/**` (나머지): `allowedOriginPatterns(...)` + `allowCredentials(true)` — 설정된 도메인만 허용

### V8 마이그레이션 설계
- `due_at`은 V3에서 이미 생성되어 있어 생략 (`ALTER TABLE ... ADD COLUMN IF NOT EXISTS` 중복 방지)
- `sla_policy`는 V2에서 이미 존재(프로젝트 레벨)하므로, 카테고리별 SLA는 별도 `sla_category_policy` 테이블로 분리
- 기본 시드: 5개 카테고리 × 3개 우선순위 = 15행/테넌트

### RiskAssessRequest 검증 흐름
- `@Pattern(regexp = "high|medium|low")` → Controller 레벨에서 소문자 강제
- `RiskMatrix.compute()` → `levelIndex()`가 내부적으로 `toLowerCase()` 적용 (이중 방어)

---

## 빌드 상태: ✅ 확인 완료

`mvn clean package -DskipTests` → **BUILD SUCCESS** (2026-05-26, Maven 3.9.16 / JDK 17).

---

## 잔여 이슈

1. **SLA 기한(due_at) 자동 계산 미구현**: `SrTicketService.create()` 내에서 `sla_category_policy`를 조회하여 `due_at`을 자동 설정하는 로직이 없음. 현재는 수동 입력 또는 null.
2. **sla_breached 자동 업데이트 미구현**: 스케줄러 또는 이벤트 기반으로 SLA 위반 여부를 주기적으로 업데이트하는 로직 필요.
3. **WebConfig `allowedOriginPatterns` 배열 처리**: `allowedOrigins.split(",")` 결과의 공백 trim이 안 될 수 있음 — 환경변수에 공백 없이 설정 권장.

---

## P2 식별 이슈 (전문가 리뷰 지적 — 미수정)

| ID | 파일 | 설명 |
|----|------|------|
| P2-1 | `auth/AuthService.java` | `auditLoginFailure(..., null)` 시 `tenantId == null`이면 로그 미기록. unknown-email 실패가 보안 감사에서 누락 가능 |
| P2-2 | `change/ChangeService.java` | `assessRisk()` 감사 detail 오류: `Map.of("impact", routing, "routing", routing)` → `impact` 키에 routing 값이 잘못 기록됨. `impactLevel` / `urgencyLevel` / `routing` 으로 분리 필요 |

---

## 후속 완료 항목 (Phase B — 2026-05-26)

| 항목 | 내용 |
|------|------|
| `lib/api.ts` | `auditApi`, `userApi` 추가 |
| `AuditLog.tsx` | mock 제거 → `auditApi.list()` 실연결, 페이지네이션·필터 |
| `SrInbox.tsx` | mock 제거 → `srApi.list()` 실연결, 행 클릭 네비게이션, SR 생성 모달 |
| `UserManagement.tsx` | mock 제거 → `userApi.list()` 실연결 |
| `ProjectManagement.tsx` | mock 제거 → `projectApi.list()` 실연결 |
| `ProjectController.java` | `ProjectSummary`에 `widgetKey`, `createdAt` 추가 |
| `SrResponse.java` | `projectName`, `requestorName`, `handlerName`, `authorName`, `changedByName` 누락 필드 추가 |
| `SrTicketService.getDetail()` | UserRepository/ProjectRepository 배치 로드, N+1 해소 |
| `AuditController.java` | 신규 (`GET /api/v1/audit`, 페이지네이션 + 사용자명 해석) |
| `AuditLogRepository.java` | 페이지네이션 쿼리 메서드 4개 추가 |
| 프론트 빌드 | `vite build` 성공 (2264 모듈, 오류 없음) |
