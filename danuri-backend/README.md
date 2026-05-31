# DANURI ITSM Backend (Phase 1 + 2)

Spring Boot 3.3 + PostgreSQL + Flyway.  
명세: `../MASTER_SPEC.md` | 구현 현황: `../MASTER_SPEC.md §14`

> **빌드 상태:** ✅ BUILD SUCCESS — `mvn clean package -DskipTests` (2026-05-26, Maven 3.9.16 / JDK 17)

## 사전 요구

- JDK 17+
- Maven 3.9+ (시스템 PATH에 없을 경우 아래 참고)
- Docker Desktop (PostgreSQL + MinIO)

### Maven PATH 미설정 시 (Windows)

```powershell
$env:PATH = "C:\Users\az200\Downloads\apache-maven-3.9.16-bin\apache-maven-3.9.16\bin;$env:PATH"
```

## 실행

```powershell
cd danuri-backend

# 1. DB 기동 (PostgreSQL + MinIO)
docker compose up -d

# 2. 백엔드 실행 (Flyway 자동 마이그레이션 포함)
mvn spring-boot:run
```

- API: http://localhost:8080
- Swagger: http://localhost:8080/swagger-ui.html
- 관리자 UI: `cd ../ITSM\ 관리자\ 화면\ 구축 && npm run dev` → http://localhost:5173

## 개발 시드 계정

| 항목 | 값 |
|------|-----|
| 이메일 | `admin@danuri.local` |
| 비밀번호 | `password` |
| 테넌트/프로젝트 ID | `44444444-4444-4444-4444-444444444444` |
| 위젯 키 | `dev-widget-key-change-in-production` |

## 빌드·테스트

```powershell
# 컴파일만 (빠름)
mvn clean package -DskipTests

# 전체 테스트
mvn test
```

### 테스트 구성 (Testcontainers PostgreSQL)

단위 테스트(상태머신·RiskMatrix·서비스 로직)는 항상 실행된다.  
**통합 테스트**(`*IntegrationTest`, `SrImmutabilityTest`)는 **Testcontainers로 실제 PostgreSQL**을 띄우고
Flyway 마이그레이션(V1~V9)을 적용해 **PG 전용 트리거(불변성)·JSONB·INET**를 실검증한다.

- Docker가 없거나 클라이언트가 데몬과 통신할 수 없으면 통합 테스트는 **자동 스킵**(`disabledWithoutDocker`) → 빌드는 깨지지 않음.
- Docker Desktop을 쓰는 Windows에서 통합 테스트를 **실제 실행**하려면 활성 컨텍스트의 파이프를 지정:

```powershell
$env:DOCKER_HOST = "npipe:////./pipe/dockerDesktopLinuxEngine"   # docker context ls 로 확인
mvn test
```

> **알려진 호환성 이슈:** 매우 최신 Docker Engine(예: 29.x)에서는 Testcontainers 1.19.x에 번들된
> docker-java(3.3.6)가 `/info` 호출에 **HTTP 400**을 받아 통합 테스트가 스킵될 수 있다.
> 이 경우 `mvn test`는 여전히 성공하며(단위 테스트만 실행), 실제 PG 검증은 호환 Docker(CI 러너 등)
> 또는 Testcontainers 버전 상향(`<testcontainers.version>` 오버라이드)으로 수행한다.

## DB 마이그레이션 이력 (Flyway)

| 버전 | 내용 |
|------|------|
| V1 | 테넌트·프로젝트·사용자·역할 스키마 |
| V2 | SLA 정책·SR 티켓·댓글·상태 로그 |
| V3 | SR 불변성 트리거 (sr_ticket UPDATE/DELETE 차단) |
| V4 | 감사 로그 테이블 (audit_log) |
| V5 | 개발 시드 데이터 (테넌트·관리자·프로젝트) |
| V6 | 변경불가 트리거 (sr_status_log, audit_log) |
| V7 | 변경관리 전체 스키마 (change_request, cab_session, work_log + 트리거) |
| V8 | SLA 추적 스키마 (sla_category_policy, sla_breached 컬럼) |
| V9 | 토큰 무효화 목록 (token_denylist — 로그아웃 JWT jti) |
| V10 | Row-Level Security (테넌트 스코프 7개 테이블 — app.current_tenant 기반 격리) |
| V11 | Layer 1 AI 분류 키워드 룰 (classification_keyword + 기본 시드 + RLS) |
| V12 | FAQ / 지식베이스 (faq + 기본 시드 + RLS) |

## API 엔드포인트

### 인증
```
POST /api/v1/auth/login       — JWT 발급 (accessToken 15분, refreshToken 7일)
POST /api/v1/auth/register    — 회원가입 (general 계정 생성 후 자동 로그인)
POST /api/v1/auth/logout      — Access/Refresh 토큰 무효화 (denylist)
POST /api/v1/auth/refresh     — 토큰 갱신
```

### 위젯 (Decision 7 — 익명 SR 폐기)
```
POST /api/v1/widget/session   — 호스트가 위젯 키 + 식별 사용자로 10분 단기 JWT 발급
                                → { widgetJwt, expiresIn }
# 위젯 JS는 widgetJwt로 POST /api/v1/sr 호출. requestor_id는 토큰에서 추출(식별된 사용자).
# 익명 등록 경로 없음 — POST /sr은 관리자 또는 위젯 JWT 인증 필수.
```

### SR (서비스 요청)
```
GET    /api/v1/sr              — 목록 (status, category, handlerId, projectId, query 필터)
POST   /api/v1/sr              — 등록 (관리자 또는 위젯 JWT 인증 필수)
GET    /api/v1/sr/{id}         — 상세 + 댓글 + 상태이력
PATCH  /api/v1/sr/{id}/status  — 상태 전환
POST   /api/v1/sr/{id}/comments — 댓글 추가 (Append-only)
PATCH  /api/v1/sr/{id}/assign  — 담당자 지정
```

### 변경관리 (CHG)
```
GET    /api/v1/changes              — 목록 (status, projectId 필터)
POST   /api/v1/changes              — 변경 계획 생성 (→ plan 상태)
GET    /api/v1/changes/{id}         — 상세 + 상태이력 + 작업로그 + CAB 세션
PATCH  /api/v1/changes/{id}/risk    — 위험도 평가 (RiskMatrix 자동 → CAB/ECAB 라우팅)
POST   /api/v1/changes/{id}/cab-submit  — CAB/ECAB 제출
POST   /api/v1/changes/{id}/approve — 승인
POST   /api/v1/changes/{id}/reject  — 거절 (reason 필수)
POST   /api/v1/changes/{id}/work-log — 작업 로그 추가
POST   /api/v1/changes/{id}/test-result — 테스트 결과 (pass → DEPLOYING, fail → REWORK)
PATCH  /api/v1/changes/{id}/close   — 종결
```

### AI 분류 (Layer 1 키워드)
```
POST   /api/v1/classify              — 제목+본문 키워드 분류 (category, subCategory, confidence, layer)
GET    /api/v1/classify/keywords     — 키워드 규칙 목록
POST   /api/v1/classify/keywords     — 규칙 추가
DELETE /api/v1/classify/keywords/{id}— 규칙 삭제
# SR 생성 시 자동 적용: 매칭 시 ai_layer_used=1, ai_confidence 기록 + 담당자 추천(suggestedHandlerId, 자동배정 X)
```

### FAQ / 지식베이스
```
GET    /api/v1/faqs           — 목록·검색 (query, category, publishedOnly)
GET    /api/v1/faqs/{id}      — 상세 (조회수 증가)
POST   /api/v1/faqs           — 등록
PATCH  /api/v1/faqs/{id}      — 수정
DELETE /api/v1/faqs/{id}      — 삭제
```

### 관리
```
GET/POST /api/v1/projects     — 프로젝트 목록·생성 (위젯키 자동발급, SaaS 한도)
        /api/v1/projects/{id}/members[/invite] · /{userId}[/role] · /widget-key/regenerate
GET    /api/v1/users                 — 사용자 목록
POST   /api/v1/users                 — 회원 등록 (관리자)
PATCH  /api/v1/users/{id}/role        — Global 역할 변경
POST   /api/v1/users/{id}/reset-password — 비밀번호 재설정 (관리자 초기화)
POST   /api/v1/users/bulk-import      — CSV 일괄 등록 (email,displayName,role)
GET /api/v1/audit             — 감사 로그 (page, size, action, targetType 필터)
GET /api/v1/portal/health     — 헬스체크 (인증 불필요)
```

위젯 SR 등록: `POST /api/v1/widget/session`로 단기 JWT 발급 → `POST /api/v1/sr` (`Authorization: Bearer {widgetJwt}`). 익명 경로 폐기(Decision 7).

## 알려진 미해결 이슈

MASTER_SPEC §15 참조.  
최근 해소: ✅ P2-1 (로그인 실패 감사 공백), ✅ P2-2 (assessRisk detail 오타),
✅ P2-3 (SLA due_at 자동계산·위반 스케줄러), ✅ P2-4 (Testcontainers PG 전환).
