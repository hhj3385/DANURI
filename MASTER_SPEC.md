# DANURI ITSM — 통합 기술 기획 명세서

> **문서 코드:** DN-SPEC-MASTER  
> **버전:** v0.4  
> **최종 수정:** 2026-05-31  
> **대상 독자:** 개발팀 내부  
> **상태:** 진행 중 (Phase 1+2 백엔드 완료, 관리자 UI 완료, 인증·프로젝트·SLA 보강)
>
> **v0.4 리뷰 반영 (2026-05-31):**
> - 멀티테넌시 Strategy 패턴 + Hibernate Filter + PG RLS 이중 가드 명시 (§3.4)
> - SaaS funnel 포지셔닝 확정, 데모 시드/리셋 추가 (§2.1, Decision 8)
> - 익명 SR 폐기 + 위젯 short-lived JWT 인증 모델 (§8 P3.1, Decision 7)
> - 위젯 보안 정책 + 첨부 AV 인터페이스 구체화 (§13.3.x)
> - P2-1/P2-2/P2-4 → P1 승격, 다음 스프린트 청산 (§15)

---

## 목차

1. [제품 개요](#1-제품-개요)
2. [두 버전 포지셔닝](#2-두-버전-포지셔닝)
3. [핵심 아키텍처 원칙](#3-핵심-아키텍처-원칙)
4. [기술 스택](#4-기술-스택)
5. [시스템 구성도](#5-시스템-구성도)
6. [데이터 모델](#6-데이터-모델)
7. [상태 머신 정의](#7-상태-머신-정의)
8. [메가 프로세스 기능 명세](#8-메가-프로세스-기능-명세)
9. [화면 목록](#9-화면-목록)
10. [API 설계 기본 구조](#10-api-설계-기본-구조)
11. [버전별 기능 비교표](#11-버전별-기능-비교표)
12. [기획 충돌 해결 결정사항](#12-기획-충돌-해결-결정사항)
13. [온프레미스 폐쇄망 고려사항](#13-온프레미스-폐쇄망-고려사항)
14. [MVP 우선순위](#14-mvp-우선순위)

---

## 1. 제품 개요

### 1.1 제품 정의

**DANURI(다누리)**는 ITIL 4 국제 표준 기반의 통합 IT서비스 관리 시스템이다.  
국가 데이터 인프라 운영 사업(NIA)에서 실증된 거버넌스 구조를 기반으로,  
공공기관 폐쇄망 환경과 일반 기업 SaaS 환경 모두를 지원하도록 설계된다.

```
한 줄 정의:
"데이터 불변성·이중 위험 평가·DevOps 루프백을 핵심 거버넌스로 하는
 ITIL 4 기반 공공/기업용 통합 서비스 관리 플랫폼"
```

### 1.2 해결하는 문제

현행 국가 데이터 인프라 운영이 이메일·메신저·Excel 기반의 수동 처리에 의존하면서:

- 처리 지연·누락·감사 추적 불가
- 정보 비대칭으로 인한 고객 만족도 저하
- 컴플라이언스 대응 어려움

**목표:** ITIL 기반 자동화로 운영 효율·고객 만족도·내부 역량 동시 향상

---

## 2. 두 버전 포지셔닝

### 2.1 버전 개요

| 구분 | SaaS 버전 (Cloud Edition) | 온프레미스 버전 (Enterprise Edition) |
|---|---|---|
| **별칭** | DANURI Cloud | DANURI Enterprise |
| **포지셔닝** | 전체 기능 체험, 빠른 도입 | 공공기관 전용, 완전 폐쇄망 |
| **네트워크** | 인터넷 연결 필요 | 완전 폐쇄망(Air-gap) 지원 |
| **보안 등급** | 일반 (TLS + 세션 인증) | 공공기관 보안 규정 준수 |
| **LLM** | OpenAI 호환 외부 API 선택 가능 | Ollama 등 로컬 모델 전용 |
| **멀티테넌시** | 완전 멀티테넌트 (공유 인프라) | 단일 테넌트 (전용 인프라) |
| **데이터 주권** | 클라우드 저장 | 기관 내부 저장 |
| **도입 방식** | 회원가입 → 즉시 사용 | 설치 패키지 + 구축 지원 |
| **주요 제한** | 사용자·프로젝트·보존 기간 제한 | 제한 없음 |

### 2.1.1 SaaS 포지셔닝 — Funnel (Decision 8)

SaaS는 **Enterprise 전환을 위한 funnel**이다. "체험판"이 아니라 가입 → 활성 사용 → 데이터 한도 임박 → Enterprise 전환의 전환 깔때기로 운영한다.

| 단계 | 신호 | 시스템 동작 |
|---|---|---|
| 가입 | `tenant.created_at` | 데모 프로젝트 자동 생성, 샘플 SR/CHG 시드 주입 |
| 활성 | 첫 SR 등록 (`tenant.first_sr_at`) | 영업 알림 (선택) |
| 한도 임박 | 보존 기간 30/60/80일, 사용자 8/10명 | 인앱 알림 + Enterprise 문의 CTA |
| 한도 초과 | 한도 도달 | 데이터 export 즉시 발급 + 견적 페이지 |

**필수 메트릭 (Phase 3):** `tenant.signup_total`, `tenant.first_sr_at`, `tenant.retention_days_remaining`, `tenant.upgrade_inquiry_total`.

**데모 운영 도구 (Phase 3):**
- 데모 프로젝트 1-click 리셋 (영업이 데모 직전 깨끗한 상태로 복원).
- 시드 데이터 자동 주입: 샘플 SR 5건, 변경요청 2건, FAQ 3건.

### 2.2 SaaS 버전 제한 정책

SaaS는 기능 제한이 아닌 **데이터 규모 제한**으로 차별화한다.  
모든 기능은 동일하게 제공되며, 아래 한도를 초과 시 Enterprise 전환 안내.

| 항목 | 무료 티어 | 유료 티어 (예정) |
|---|---|---|
| 프로젝트 수 | 3개 | 무제한 |
| 프로젝트당 멤버 | 10명 | 무제한 |
| SR 티켓 보존 기간 | 90일 | 무제한 |
| 변경 이력 보존 | 30일 | 무제한 |
| 첨부파일 용량 | 500MB / 프로젝트 | 무제한 |
| AI 자동 분류 | 월 500건 (LLM Layer) | 무제한 |

> **설계 원칙:** 제한은 DB row TTL + soft-delete 기반으로 구현. 하드 삭제 없음(불변성 원칙).  
> 만료된 데이터는 읽기 전용 아카이브로 전환.

---

## 3. 핵심 아키텍처 원칙

이 세 원칙은 타협 불가. 구현 방식은 바꿀 수 있어도 원칙은 보존한다.

### 3.1 데이터 불변성 (Data Immutability)

```
원칙: 모든 티켓과 변경 레코드는 생성 후 수정 불가. Append-only.
```

- 티켓 본문(title, description, category) 수정 금지
- 수정이 필요한 경우 → **새 버전 레코드** 생성 + 이전 버전 참조 보존
- 댓글·메모만 추가 가능 (삭제 불가, 삭제 표시만)
- 승인 결과·작업 로그 영구 보존
- UI에서 편집 버튼 비노출 (열람/댓글만 허용)

**구현:**
```sql
-- 티켓은 INSERT만 허용, UPDATE 트리거로 차단
-- 이력은 별도 ticket_history 테이블에 누적
-- 상태 변경도 status_log 테이블에 INSERT로만 기록
```

### 3.2 독립적 위험 평가 (Dual-Axis Risk Assessment)

```
원칙: 영향도(Impact)와 긴급도(Urgency)를 독립적으로 평가.
      합산 매트릭스로 CAB/ECAB 자동 라우팅.
```

**평가 매트릭스:**

|  | 긴급도 높음 | 긴급도 중간 | 긴급도 낮음 |
|---|---|---|---|
| **영향도 높음** | ECAB | ECAB | CAB |
| **영향도 중간** | ECAB | CAB | CAB |
| **영향도 낮음** | CAB | CAB | CAB |

- 영향도: 서버 다운타임 범위, 코드 변경 규모, 영향 사용자 수
- 긴급도: 서비스 중단 여부, 비즈니스 손실 규모, 시간 민감도
- 관리자가 두 축을 **별도로** 선택 → 시스템이 자동 라우팅
- 관리자는 결과 라우팅 **열람만 가능**, 직접 변경 불가 (거버넌스 보호)
  - 예외: Super Admin만 오버라이드 가능하며 사유 필수 기록

### 3.3 DevOps 루프백 (Re-work Workflow)

```
원칙: 실패 시 하드 종료(reject+end) 금지. 이전 단계로 강제 복귀.
```

| 실패 상황 | 동작 |
|---|---|
| 변경 테스트 실패 | 작업 단계로 복귀 (상태: `CHG_REWORK`) |
| CAB 승인 거절 | 계획 수립 단계로 복귀 (상태: `CHG_REPLAN`) |
| ECAB 거절 | 계획 수립 단계로 복귀 + 긴급 사유 기록 |
| SR 처리 반려 | 배정 단계로 복귀 (상태: `SR_REASSIGN`) |

- 루프백 시 기존 데이터는 그대로 보존 (불변성 원칙과 연동)
- 루프백 사유는 필수 입력 (감사 로그 자동 기록)
- 루프백 횟수 제한 없음 (단, 이력에 모두 기록)

### 3.4 멀티테넌시 전략 (Strategy Pattern + Hibernate Filter + PG RLS)

멀티테넌시는 런타임 if 분기가 아니라 **빌드 시점 Strategy 주입 + Hibernate Filter + PostgreSQL RLS 이중 가드**로 구현한다. RLS 정책 누락 한 줄로 전 테넌트 데이터가 노출되는 사고를 막는 것이 목적.

```
┌─────────────────────────────────────────────────┐
│   MultiTenancyStrategy (interface)               │
│   - applyTenantFilter(Session): void             │
│   - currentTenantId(): UUID                       │
│   - validateAccess(entity): void                  │
└──────────────┬──────────────────────────────────┘
               │ @Profile 분기
        ┌──────┴──────┐
        ▼             ▼
[SaasRlsStrategy]  [SingleTenantStrategy]
  Hibernate filter   currentTenantId() = SYSTEM_TENANT
  + PG SET LOCAL     filter 비활성
  + RLS 정책          (온프레미스 단일 테넌트)
```

**구현 요구사항:**

1. **Hibernate Filter** — tenant-aware 엔티티는 `@FilterDef(name="tenantFilter")` + `@Filter`. 매 트랜잭션 시작 시 AOP 인터셉터가 strategy의 `applyTenantFilter(session)` 호출.
2. **PostgreSQL RLS** — `sr_ticket`, `change_request`, `audit_log` 등 핵심 테이블에 RLS 정책. 매 요청 시작 시 `SET LOCAL app.current_tenant = ?` 실행. Hibernate Filter를 우회하는 native query까지 가드.
3. **ArchUnit 빌드 가드** — 모든 Repository public 메서드는 `Tenant`를 메서드명에 포함하거나 `@TenantFiltered` 어노테이션. 누락 시 빌드 실패.
4. **TenantContext 누출 방지** — `TaskDecorator`로 `@Async`/`@Scheduled` 스레드에 컨텍스트 복사 또는 명시적 `SystemTenantContext` 설정. JWT 필터 `finally`에서 `TenantContext.clear()` 보장.

**스코프:** 신규 코드는 위 패턴 강제. 기존 Specification 수동 필터(`SrTicketService.list` 등)는 Hibernate Filter 도입 후 제거.

---

## 4. 기술 스택

### 4.1 공통 스택

| 레이어 | 기술 | 비고 |
|---|---|---|
| **프론트엔드** | React 18 + TypeScript | Vite 빌드 |
| **UI 라이브러리** | shadcn/ui + Tailwind CSS | 기존 Figma 화면 기반 |
| **폰트** | 시스템 폰트 스택 | CDN 의존성 제거 |
| **차트** | Recharts | 기존 화면 그대로 |
| **상태 관리** | React Context + 필요 시 Zustand | |
| **라우팅** | React Router v7 | |
| **백엔드** | Spring Boot 3.x (Java 17+) | |
| **API** | REST API (JSON) | OpenAPI 3.0 문서화 |
| **DB** | PostgreSQL 15+ | |
| **인증** | JWT + Refresh Token | |
| **파일 저장** | MinIO (S3 호환, 로컬 설치 가능) | |

### 4.2 시스템 폰트 스택

```css
font-family: system-ui, -apple-system, BlinkMacSystemFont,
             'Segoe UI', Roboto, 'Helvetica Neue', Arial,
             'Noto Sans KR', sans-serif;
```

> Pretendard·Google Fonts CDN 의존성 완전 제거.  
> 한글은 OS 기본 한글 폰트(Malgun Gothic, Apple SD Gothic Neo 등)로 fallback.

### 4.3 버전별 추가 스택

**SaaS 전용:**

| 항목 | 기술 |
|---|---|
| 컨테이너 오케스트레이션 | Kubernetes (EKS/GKE) |
| 멀티테넌트 DB 격리 | Row-level Security (PostgreSQL RLS) |
| LLM (Layer 2) | OpenAI API 호환 엔드포인트 (선택) |
| CDN | CloudFront 등 |
| 메일 발송 | SES / SendGrid |

**온프레미스 전용:**

| 항목 | 기술 |
|---|---|
| 컨테이너 | Docker Compose (단순) or Kubernetes (대규모) |
| LLM (Layer 2) | **Ollama** (로컬 모델 서버) |
| 권장 모델 | Mistral 7B / Llama 3 8B / Qwen 2.5 7B (한국어 성능 기준) |
| 메일 발송 | 내부 SMTP 서버 연동 |
| SSO/인증 | 내부 LDAP / AD 연동 (선택) |
| 폰트 | 번들 내 포함 또는 내부 파일 서버 |

### 4.4 LLM 연동 아키텍처

```
2-Layer AI 분류:

Layer 1 (키워드 룰)
  - 입력: SR 제목 + 본문
  - 처리: 사전 정의된 키워드 매핑 테이블 (DB)
  - 비용: $0, 응답: < 10ms
  - 결과: 유형 분류 + 담당자 추천 (매핑 테이블 기반)
  - 매칭 실패 시: Layer 2로 위임

Layer 2 (LLM 추론)
  - 입력: SR 요약 (최대 500자 trim)
  - 처리: Ollama (온프레미스) / OpenAI 호환 API (SaaS)
  - 비용: 토큰 과금 (SaaS) / 로컬 GPU (온프레미스)
  - 결과: 유형 분류 확신도 + 담당자 추천
  - 추론 실패 시: '미분류' 상태로 저장, 관리자 수동 처리

API 계약:
  POST /api/v1/classify
  { "text": "...", "maxTokens": 200 }
  → { "category": "...", "subCategory": "...", "confidence": 0.87, "suggestedHandlers": [...] }
```

**Ollama 연동 설정 (온프레미스):**
```yaml
# application-onpremise.yml
ai:
  layer2:
    provider: ollama
    baseUrl: http://localhost:11434
    model: mistral:7b
    timeoutMs: 10000
    enabled: true
```

**SaaS 연동 설정:**
```yaml
# application-saas.yml
ai:
  layer2:
    provider: openai-compatible
    baseUrl: ${AI_API_BASE_URL}
    apiKey: ${AI_API_KEY}
    model: ${AI_MODEL_NAME}
    timeoutMs: 15000
    enabled: true
```

---

## 5. 시스템 구성도

### 5.1 SaaS 구성

```
[사용자 브라우저]
       │
       ▼
[CloudFront / CDN]
       │
       ▼
[Frontend (React SPA)] ──── [Backend API (Spring Boot)]
                                    │
                    ┌───────────────┼───────────────┐
                    ▼               ▼               ▼
              [PostgreSQL]      [MinIO]         [Ollama or
               (RLS 기반        (파일 저장)      외부 LLM API]
               멀티테넌트)
                    │
              [Redis]
              (세션 캐시)
```

### 5.2 온프레미스 구성

```
[기관 내부망]
       │
[사용자 브라우저] ─────────────────────────────────────────
                                                         │
                  [고객 포털 / 위젯]  [관리자 화면]        │
                         │                │              │
                         └────────────────┘              │
                                  │                      │
                         [Nginx (Reverse Proxy)]          │
                                  │                      │
                    [Backend API (Spring Boot)]            │
                         │              │                 │
                  [PostgreSQL]       [MinIO]          [Ollama]
                  (단일 테넌트)      (내부 파일 서버)  (로컬 LLM)
                         │
                   [내부 SMTP]
                   [LDAP/AD]
```

### 5.3 고객 포털 접근 방식 (두 모드 모두 지원)

```
Mode A: 독립 포털 페이지
  https://itsm.기관.go.kr/portal
  → 기관 IT 포털로 직접 접근

Mode B: JS 위젯 임베딩
  <script src="https://itsm.기관.go.kr/widget.js"
          data-key="프로젝트_위젯_키" />
  → 기존 내부 포털/인트라넷에 채팅 위젯 형태로 삽입
```

---

## 6. 데이터 모델

### 6.1 핵심 엔티티 관계

```
Tenant (테넌트)
  └── Project (프로젝트) [1:N]
        ├── ProjectMember (프로젝트 멤버) [N:M → User]
        ├── SlaPolicy (SLA 정책)
        ├── WidgetKey (위젯 키)
        ├── SrTicket (SR 티켓) [1:N]
        │     ├── TicketComment (댓글/메모) [1:N]
        │     ├── TicketAttachment (첨부) [1:N]
        │     └── TicketStatusLog (상태 이력) [1:N]
        └── ChangeRequest (변경 요청) [1:N]
              ├── RiskAssessment (위험 평가)
              ├── CabSession (CAB/ECAB 회의)
              ├── WorkLog (작업 기록) [1:N]
              └── ChangeStatusLog (상태 이력) [1:N]

User (사용자)
  ├── GlobalRole (시스템 등급)
  └── ProjectMember → LocalRole (프로젝트 역할)

AuditLog (전체 감사 로그) — 모든 액션 기록
```

### 6.2 주요 테이블 정의

#### Tenant

```sql
CREATE TABLE tenant (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code        VARCHAR(50) UNIQUE NOT NULL,  -- 'danuri-nia', 'acme-corp'
  name        VARCHAR(200) NOT NULL,
  plan        VARCHAR(20) NOT NULL DEFAULT 'saas_free',
              -- 'saas_free' | 'saas_paid' | 'enterprise'
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  is_active   BOOLEAN NOT NULL DEFAULT true
);
```

#### Project

```sql
CREATE TABLE project (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id       UUID NOT NULL REFERENCES tenant(id),
  code            VARCHAR(50) NOT NULL,       -- 'NIA-NSDP', 'GW-PORTAL'
  name            VARCHAR(200) NOT NULL,
  widget_key      VARCHAR(64) UNIQUE,         -- 위젯 임베딩 키
  sla_policy_id   UUID REFERENCES sla_policy(id),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, code)
);
```

#### User (시스템 계정)

```sql
CREATE TABLE "user" (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id       UUID NOT NULL REFERENCES tenant(id),
  email           VARCHAR(255) NOT NULL,
  password_hash   TEXT,                       -- LDAP 연동 시 NULL
  global_role     VARCHAR(30) NOT NULL,
              -- 'super_admin' | 'internal' | 'customer' | 'general'
  display_name    VARCHAR(100) NOT NULL,
  auth_provider   VARCHAR(20) DEFAULT 'local',  -- 'local' | 'ldap' | 'sso'
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_login_at   TIMESTAMPTZ,
  is_active       BOOLEAN NOT NULL DEFAULT true,
  UNIQUE (tenant_id, email)
);
```

#### ProjectMember (프로젝트 역할)

```sql
CREATE TABLE project_member (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id    UUID NOT NULL REFERENCES project(id),
  user_id       UUID NOT NULL REFERENCES "user"(id),
  local_role    VARCHAR(30) NOT NULL,
              -- 'project_owner' | 'approver' | 'handler' | 'requestor' | 'viewer'
  invited_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  invited_by    UUID REFERENCES "user"(id),
  UNIQUE (project_id, user_id)
);
```

#### SrTicket (SR 티켓 — Append-only)

```sql
CREATE TABLE sr_ticket (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id      UUID NOT NULL REFERENCES project(id),
  ticket_no       VARCHAR(30) NOT NULL UNIQUE,  -- 'SR-2026-04812'
  title           TEXT NOT NULL,
  description     TEXT NOT NULL,
  category        VARCHAR(50) NOT NULL,   -- 서비스 요청|장애|문의|점검|보안
  sub_category    VARCHAR(100),
  priority        VARCHAR(10) NOT NULL DEFAULT 'medium',  -- 'high'|'medium'|'low'
  status          VARCHAR(30) NOT NULL DEFAULT 'new',
  requestor_id    UUID NOT NULL REFERENCES "user"(id),
  handler_id      UUID REFERENCES "user"(id),
  ai_confidence   NUMERIC(4,3),           -- Layer 2 분류 확신도 (0.000~1.000)
  ai_layer_used   SMALLINT,               -- 1 or 2
  source          VARCHAR(20) DEFAULT 'portal',  -- 'portal' | 'widget' | 'api'
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  closed_at       TIMESTAMPTZ,
  due_at          TIMESTAMPTZ,            -- SLA 기한
  -- 불변성: title/description/category는 INSERT 후 UPDATE 금지
  -- DB 트리거로 강제
);
```

#### ChangeRequest (변경 요청)

```sql
CREATE TABLE change_request (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id        UUID NOT NULL REFERENCES project(id),
  change_no         VARCHAR(30) NOT NULL UNIQUE,  -- 'CHG-2026-0065'
  title             TEXT NOT NULL,
  description       TEXT NOT NULL,
  change_type       VARCHAR(50) NOT NULL,    -- 시스템 업그레이드|네트워크 변경|...
  -- 이중 위험 평가 (핵심)
  impact_level      VARCHAR(10),             -- 'high'|'medium'|'low'
  urgency_level     VARCHAR(10),             -- 'high'|'medium'|'low'
  risk_routing      VARCHAR(10),             -- 'CAB'|'ECAB' (자동 계산)
  -- 일정
  planned_start_at  TIMESTAMPTZ,
  planned_end_at    TIMESTAMPTZ,
  -- 롤백
  rollback_plan     TEXT,
  rollback_template_id UUID REFERENCES rollback_template(id),
  -- 상태
  status            VARCHAR(30) NOT NULL DEFAULT 'plan',
  requester_id      UUID NOT NULL REFERENCES "user"(id),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

#### TicketStatusLog / ChangeStatusLog (상태 이력 — INSERT만)

```sql
CREATE TABLE ticket_status_log (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id   UUID NOT NULL REFERENCES sr_ticket(id),
  from_status VARCHAR(30),
  to_status   VARCHAR(30) NOT NULL,
  changed_by  UUID NOT NULL REFERENCES "user"(id),
  reason      TEXT,               -- 루프백 시 필수
  is_loopback BOOLEAN DEFAULT false,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- ChangeRequest도 동일 패턴의 change_status_log 존재
```

#### AuditLog (전체 감사 로그)

```sql
CREATE TABLE audit_log (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id   UUID NOT NULL REFERENCES tenant(id),
  actor_id    UUID REFERENCES "user"(id),
  action      VARCHAR(100) NOT NULL,   -- 'TICKET_CREATE', 'STATUS_CHANGE', ...
  target_type VARCHAR(50),             -- 'SR_TICKET', 'CHANGE_REQUEST', 'USER', ...
  target_id   UUID,
  detail      JSONB,                   -- 변경 전후 값 등
  ip_address  INET,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- 이 테이블은 절대 UPDATE/DELETE 금지. INSERT 전용.
```

---

## 7. 상태 머신 정의

기존 Figma 화면에서 컴포넌트마다 달랐던 상태값을 단일 정의로 통일한다.

### 7.1 SR 티켓 상태 (SR_STATUS)

```
[new] → [assigned] → [in_progress] → [resolved] → [closed]
                                ↘                      ↗
                           [reassign] ──────────────────
                    (루프백: 반려 시 assigned로 복귀)

오류 상태:
  any → [error] → (관리자 수동 처리 후) → [new] or [assigned]
```

| 코드 | 한글 표시 | 관리자 화면 | 사용자 포털 |
|---|---|---|---|
| `new` | 신규 접수 | 신규 접수 | 접수 |
| `assigned` | 담당 지정 | 담당 지정 | 배정 |
| `in_progress` | 처리중 | 처리중 | 처리중 |
| `reassign` | 재배정 (루프백) | 재배정 | 처리중 |
| `resolved` | 처리 완료 | 처리 완료 | 완료 |
| `closed` | 종결 | 종결 | 완료 |
| `error` | 오류 | 오류 | — |
| `ai_pending` | AI 분류 중 | 자동 추천 대기 | 접수 |
| `unclassified` | 미분류 | 미분류 | 접수 |

> **UI 규칙:** 사용자 포털에서는 내부 상태 코드 노출 금지. 위 매핑 컬럼만 표시.

### 7.2 변경 요청 상태 (CHG_STATUS)

```
[plan] → [risk_assess] → [cab_pending | ecab_pending]
              ↓                    ↓
         [replan] ←──── 거절 ──── [approved]
         (루프백)                      ↓
                              [in_work] → [in_test]
                                              ↓
                                    [rework] ←── 실패
                                    (루프백)
                                              ↓ 성공
                                        [deploying]
                                              ↓
                                         [closed]
```

| 코드 | 한글 표시 |
|---|---|
| `plan` | 계획 수립 |
| `risk_assess` | 위험도 평가 |
| `cab_pending` | CAB 승인 대기 |
| `ecab_pending` | ECAB 승인 대기 |
| `replan` | 재계획 (루프백) |
| `approved` | 승인 완료 |
| `in_work` | 작업 중 |
| `in_test` | 테스트 중 |
| `rework` | 재작업 (루프백) |
| `deploying` | 배포 중 |
| `closed` | 종결 |
| `cancelled` | 취소 |

### 7.3 AI 분류 결과 상태

```
SR 생성 시:
  1. Layer 1 (키워드) 시도
     → 매칭 성공: status = 'new', ai_layer_used = 1
     → 매칭 실패: Layer 2 시도 (비동기)
  2. Layer 2 (LLM) 시도
     → 성공 (confidence ≥ 0.70): status = 'new', ai_layer_used = 2
     → 낮은 확신도 (0.50~0.69): status = 'unclassified', 관리자 확인 필요
     → 실패: status = 'unclassified'
```

---

## 8. 메가 프로세스 기능 명세

### P1. 회원 관리

#### P1.1 개인 회원가입
- 이메일 + 비밀번호 입력 → 이메일 인증 → 계정 생성
- `global_role = 'general'` 로 자동 설정
- 온프레미스: LDAP/AD 연동 시 사내 계정으로 자동 생성

#### P1.2 관리자 일괄 등록
- CSV 업로드 (이름, 이메일, 역할)
- 일괄 초대 메일 발송 (온프레미스: 내부 SMTP)
- 처리 결과 리포트 다운로드

#### P1.3 로그인 및 세션
- JWT Access Token (15분) + Refresh Token (7일)
- 세션 만료 UI 카운트다운 (현재 Figma에 구현됨)
- 동시 세션 제한: 온프레미스 설정 가능 (기본 1세션)
- 로그인 이력 → audit_log 기록

#### P1.4 비밀번호 정책 (온프레미스)
- 최소 길이, 복잡도, 만료 주기 관리자 설정
- 초기 비밀번호 강제 변경

---

### P2. 프로젝트 관리

#### P2.1 프로젝트 생성
- 코드, 이름, 설명 입력
- 위젯 키 자동 발급 (32자 UUID 기반)
- SLA 기본 정책 자동 적용

#### P2.2 SLA 설정
- 티켓 유형별 응답 시간 목표 (Response Time)
- 티켓 유형별 해결 시간 목표 (Resolution Time)
- 알림 트리거 설정 (SLA 50%, 80%, 100% 도달 시)

#### P2.3 멤버 초대 및 역할 매핑
- 이메일 초대 → 프로젝트에 로컬 역할 지정
- 로컬 역할: `project_owner | approver | handler | requestor | viewer`
- 역할 변경 이력 → audit_log 기록

#### P2.4 위젯 관리
- 위젯 키 재발급 (구 키 즉시 무효화)
- 허용 도메인 화이트리스트 (SaaS 전용)
- 위젯 표시 언어·테마 설정

---

### P3. SR 관리

#### P3.1 SR 등록 (사용자)
- **포털 접근:** 독립 포털 페이지 또는 JS 위젯 임베딩
- 입력: 제목, 설명, 유형 선택 (선택), 첨부파일
- 시스템 자동 수집: 접속 IP, 브라우저, OS, 타임스탬프
- 저장 즉시 `ai_pending` 상태 → AI 분류 비동기 실행

**SR은 항상 식별된 사용자에서 발생한다 (Decision 7 — 익명 SR 폐기).** 위젯은 호스트 페이지의 인증 컨텍스트를 short-lived JWT로 전달받는다.

**위젯 인증 흐름:**

```
1. 호스트 페이지(서버) → 백엔드
   POST /api/v1/widget/session
   { "widget_key": "...", "user_id": "host-user-id", "display_name": "..." }
   → { "widget_jwt": "...", "expires_in": 600 }

2. 호스트 페이지가 위젯 JS에 widget_jwt 주입
   <script src="/widget.js" data-jwt="..." />

3. 위젯 JS는 widget_jwt로 SR 등록
   POST /api/v1/sr  Authorization: Bearer {widget_jwt}
   → requestor_id는 widget_jwt에서 추출

4. widget_jwt 미주입 또는 만료 시 위젯은 "로그인이 필요합니다" 표시
   → 호스트 페이지가 SSO/로그인 트리거
```

- `requestor_id`는 NOT NULL 유지. 익명 system user(`WIDGET_SYSTEM_USER_ID`) 패턴은 제거.
- 위젯 JWT는 10분 단기 만료. 회전은 호스트 페이지가 담당.
- rate limit/origin allowlist는 §13.3.1 참조.

#### P3.2 2-Layer AI 분류

```
[SR 저장] → Layer 1 키워드 매칭
              │
         매칭 성공 ──→ category/sub_category 저장
                        handler 추천 (매핑 테이블)
                        status = 'new'
              │
         매칭 실패 ──→ Layer 2 LLM 호출 (비동기 큐)
                         │
                    confidence ≥ 0.70 ──→ 자동 분류 + 추천
                    confidence 0.50~0.69 → 미분류 + 관리자 확인
                    실패 / timeout ──────→ 미분류
```

#### P3.3 담당자 배정 (관리자)
- AI 추천 담당자 표시 + 관리자 최종 확정
- 수동 배정 가능
- 배정 시 담당자 알림 (메일/내부 알림)

#### P3.4 처리 및 완료
- 담당자: 처리 내용 메모 입력 (Append-only)
- 처리 완료 → 사용자 알림
- 사용자 확인 후 최종 종결 또는 재처리 요청

#### P3.5 SR 이력 조회
- 전체 상태 이력 (ticket_status_log)
- 댓글/메모 타임라인
- 담당자 변경 이력
- AI 분류 결과 및 확신도

---

### P4. 변경 관리

#### P4.1 변경 계획 수립
- 변경 대상, 일정(시작/종료), 롤백 계획 필수 입력
- 롤백 체크리스트 템플릿 선택 (관리자가 사전 정의)
- 저장 → `plan` 상태

#### P4.2 위험도 평가 (핵심 차별점)
- **영향도(Impact)** 선택: 높음/중간/낮음
  - 평가 기준: 서버 다운타임 범위, 코드 변경 규모, 영향 사용자 수
- **긴급도(Urgency)** 선택: 높음/중간/낮음
  - 평가 기준: 서비스 중단 여부, 비즈니스 손실, 시간 제약
- 시스템이 매트릭스 기반 `risk_routing` 자동 계산 (CAB/ECAB)
- 관리자는 결과를 열람만 가능. 변경 불가. (Super Admin 예외)
- 저장 → `risk_assess` 상태

#### P4.3 CAB/ECAB 승인

**CAB (일반 변경):**
- 주기적 회의 스케줄 기반 (기관 정책)
- CAB 멤버(`approver` 역할)에게 알림
- 모든 멤버 승인 또는 다수결 (정책 설정)
- 승인 → `approved`, 거절 → `replan` (루프백)

**ECAB (긴급 변경):**
- 즉시 알림, 빠른 승인 프로세스
- 최소 승인자 수 설정 (기본 1명)
- 거절 → `replan` (루프백 + 긴급 거절 사유 필수)

#### P4.4 작업 및 테스트
- 작업 로그 입력 (Append-only, 타임스탬프 자동)
- 테스트 결과 기록
- 테스트 실패 → `rework` 상태 (루프백, 사유 필수)
- 테스트 성공 → `deploying`

#### P4.5 배포 및 종결
- 배포 완료 기록
- 롤백 발생 시 롤백 기록 (롤백 체크리스트 항목 체크)
- 최종 종결 → `closed`
- 종결 후 변경 이력 영구 보존

---

## 9. 화면 목록

### 9.1 관리자 화면 (기존 Figma 기반 재활용)

> 경로는 기존 Figma 화면 기준. 실제 구현 시 세부 조정 가능.

| # | 경로 | 화면명 | 구현 상태 | 비고 |
|---|---|---|---|---|
| 1 | `/` | 통합 대시보드 | Figma 완료 | KPI 타일, 최근 SR, 변경 일정 |
| 2 | `/sr-dashboard` | SR 대시보드 | Figma 완료 | 유형별 현황, SLA 달성률 |
| 3 | `/sla-dashboard` | SLA 대시보드 | Figma 완료 | 지표별 달성률 추이 |
| 4 | `/change-dashboard` | 변경관리 대시보드 | Figma 완료 | 파이프라인, 롤백률 |
| 5 | `/audit-log` | 감사 이력 | Figma 완료 | 전체 액션 로그 조회 |
| 6 | `/sr-inbox` | SR 접수 목록 | Figma 완료 | 필터·정렬·벌크 처리 |
| 7 | `/sr/:id` | SR 상세·처리 | **미구현** | Append-only 메모, 상태 전환 |
| 8 | `/change` | 변경 요청 목록 | **미구현** | CHG 번호 목록 |
| 9 | `/change/new` | 변경 계획 수립 | **미구현** | 이중 위험 평가 포함 |
| 10 | `/change/:id` | 변경 상세·처리 | **미구현** | 루프백 UI 포함 |
| 11 | `/users` | 회원 관리 | Figma 완료 | |
| 12 | `/projects` | 프로젝트 관리 | Figma 완료 | |
| 13 | `/faq` | FAQ / 지식베이스 | Figma 완료 | |
| 14 | `/sla-stats` | SLA 지표 정의 | Figma 완료 | |
| 15 | `/settings` | 환경설정 | Figma 완료 | 공통코드·롤백·키워드·LLM·결재선 |

### 9.2 사용자 포털 화면

| # | 경로 | 화면명 | 구현 상태 |
|---|---|---|---|
| 1 | `/portal` | 홈 | Figma 완료 |
| 2 | `/portal` (tab: new) | SR 신청 | Figma 완료 |
| 3 | `/portal` (tab: my) | 내 요청 목록 | Figma 완료 |
| 4 | `/portal/sr/:id` | 내 SR 상세 | **미구현** |
| 5 | `/portal` (tab: faq) | FAQ 검색 | Figma 완료 |
| 6 | `/portal` (tab: notice) | 공지사항 | Figma 완료 |
| 7 | `/widget` | 임베딩 위젯 뷰 | **미구현** |

### 9.3 추가 필요 화면 (기획에는 있으나 미작성)

| 화면명 | 설명 |
|---|---|
| 로그인 / 회원가입 | JWT 기반, LDAP 연동 옵션 |
| 비밀번호 재설정 | 이메일 / 관리자 초기화 |
| CAB 승인 화면 | Approver 전용, 투표 UI |
| 시스템 모니터링 | 온프레미스 헬스체크, 서비스 상태 |
| 테넌트 관리 (슈퍼 어드민) | SaaS 전용 |

---

## 10. API 설계 기본 구조

### 10.1 기본 규칙

```
Base URL:
  SaaS:         https://api.danuri.io/v1
  온프레미스:    https://itsm.기관.go.kr/api/v1

인증:
  Authorization: Bearer {access_token}

테넌트 식별 (SaaS):
  X-Tenant-ID: {tenant_id}
  또는 subdomain: {tenant}.danuri.io

응답 포맷:
  { "data": {...}, "meta": {...}, "error": null }
  { "data": null, "meta": {...}, "error": { "code": "...", "message": "..." } }

페이지네이션:
  GET /resource?page=1&size=20&sort=created_at&dir=desc
  → meta: { "total": 150, "page": 1, "size": 20, "totalPages": 8 }
```

### 10.2 주요 엔드포인트 목록

#### 인증
```
POST   /auth/login
POST   /auth/refresh
POST   /auth/logout
POST   /auth/register
POST   /auth/password-reset/request
POST   /auth/password-reset/confirm
```

#### SR 티켓
```
GET    /sr                          # 목록 (필터: status, category, assignee, ...)
POST   /sr                          # 생성
GET    /sr/:id                      # 상세
POST   /sr/:id/comments             # 댓글 추가 (Append-only)
PATCH  /sr/:id/status               # 상태 전환 (제한된 전환만 허용)
PATCH  /sr/:id/assign               # 담당자 변경
GET    /sr/:id/history              # 상태 이력
GET    /sr/:id/attachments          # 첨부파일 목록
POST   /sr/:id/attachments          # 첨부 업로드
```

#### 변경 요청
```
GET    /changes
POST   /changes                     # 변경 계획 생성
GET    /changes/:id
PATCH  /changes/:id/risk            # 위험도 평가 저장
POST   /changes/:id/cab-submit      # CAB/ECAB 제출
POST   /changes/:id/approve         # 승인 (Approver 전용)
POST   /changes/:id/reject          # 거절 → 루프백
POST   /changes/:id/work-log        # 작업 로그 추가
POST   /changes/:id/test-result     # 테스트 결과 기록
PATCH  /changes/:id/close           # 종결
```

#### 프로젝트
```
GET    /projects
POST   /projects
GET    /projects/:id
PATCH  /projects/:id/settings
GET    /projects/:id/members
POST   /projects/:id/members/invite
DELETE /projects/:id/members/:userId
GET    /projects/:id/widget-key
POST   /projects/:id/widget-key/regenerate
```

#### 사용자
```
GET    /users
POST   /users/bulk-import
GET    /users/:id
PATCH  /users/:id/role              # Global 역할 변경
GET    /users/:id/audit             # 개인 감사 이력
```

#### AI 분류
```
POST   /classify                    # SR 분류 요청 (내부용)
GET    /classify/keywords           # 키워드 규칙 목록
POST   /classify/keywords           # 키워드 규칙 추가
DELETE /classify/keywords/:id
GET    /classify/llm/status         # LLM 연결 상태 확인
```

#### SLA
```
GET    /sla/policies                # 카테고리×우선순위 SLA 목표 정책 목록 (테넌트 단위)
# due_at은 SR 생성 시 자동 계산, sla_breached는 스케줄러가 자동 표시 (별도 엔드포인트 없음)
```

#### 감사 로그
```
GET    /audit                       # 전체 감사 로그 (Super Admin)
GET    /audit?target_type=SR_TICKET&target_id=:id  # 특정 대상 이력
```

---

## 11. 버전별 기능 비교표

| 기능 | SaaS | 온프레미스 | 비고 |
|---|:---:|:---:|---|
| **SR 관리 (전체)** | ✅ | ✅ | |
| **변경 관리 (전체)** | ✅ | ✅ | |
| **CAB/ECAB 자동 라우팅** | ✅ | ✅ | |
| **DevOps 루프백** | ✅ | ✅ | |
| **데이터 불변성** | ✅ | ✅ | |
| **감사 로그** | ✅ | ✅ | |
| **2-Layer AI 분류** | ✅ | ✅ | LLM 엔드포인트만 다름 |
| **FAQ / 지식베이스** | ✅ | ✅ | |
| **SLA 관리** | ✅ | ✅ | |
| **멀티 프로젝트** | ✅ (3개 제한) | ✅ (무제한) | |
| **멤버 수** | ✅ (10명 제한) | ✅ (무제한) | |
| **데이터 보존** | 90일 제한 | 무제한 | |
| **위젯 임베딩** | ✅ | ✅ | |
| **독립 포털** | ✅ | ✅ | |
| **LLM** | 외부 API 선택 | Ollama 로컬 | |
| **LDAP/AD 연동** | ❌ | ✅ | |
| **완전 폐쇄망** | ❌ | ✅ | |
| **멀티테넌트** | ✅ | ❌ (단일 테넌트) | |
| **테넌트 관리 UI** | ✅ (슈퍼 어드민) | ❌ | |
| **커스텀 도메인** | 유료 티어 | N/A | |
| **보안 등급** | 일반 (TLS) | 공공기관 규정 준수 | |
| **설치 방식** | 회원가입 | Docker 패키지 | |

---

## 12. 기획 충돌 해결 결정사항

Figma 화면 분석에서 발견된 충돌을 아래와 같이 결정한다.

### Decision 1: 위험도 평가 — 이중 축으로 통일

**기존 Figma:** `risk: '높음'|'중간'|'낮음'` 단일 값  
**결정:** 영향도(impact_level) × 긴급도(urgency_level) 두 개 필드로 분리, risk_routing은 자동 계산

```typescript
// 변경 요청 위험 평가 폼
interface RiskAssessment {
  impact_level: 'high' | 'medium' | 'low';   // 영향도
  urgency_level: 'high' | 'medium' | 'low';  // 긴급도
  // risk_routing은 서버가 자동 계산, 클라이언트는 읽기만
  risk_routing?: 'CAB' | 'ECAB';
}
```

### Decision 2: SR 유형에서 '변경' 제거

**기존 Figma:** SR 요청 유형 중 '변경' 포함  
**결정:** SR 유형에서 '변경' 삭제. 변경 요청은 별도 CHG 번호 체계로만 처리.

**SR 유형 (확정):** 서비스 요청 | 장애 | 문의 | 점검 | 보안 (5종)  
**변경 요청:** 별도 `/changes` 경로, CHG-YYYY-NNNN 번호 체계

> **근거:** 기획 원칙상 변경 관리는 독립 메가 프로세스. SR과 혼재 시 거버넌스 훼손.

### Decision 3: 상태값 단일 정의로 통일

7.1~7.2 항목의 상태 머신이 공식 정의.  
기존 Figma 3개 컴포넌트의 서로 다른 상태값은 모두 위 정의로 교체.

### Decision 4: 고객 포털 — 두 모드 모두 지원

독립 포털 페이지 + JS 위젯 임베딩을 동시 지원.  
위젯 키 기반 인증으로 어느 내부 포털에도 삽입 가능.

### Decision 5: 데이터 불변성 — DB 트리거 강제

UI에서 편집 버튼 비노출과 동시에 DB 레벨에서 UPDATE 트리거로 강제 차단.  
`sr_ticket.title`, `sr_ticket.description`, `sr_ticket.category` 필드 수정 시 트리거 오류 발생.

### Decision 6: CAB/ECAB 라우팅 — 시스템 자동, 오버라이드 제한

자동 계산된 routing은 관리자가 UI에서 변경 불가.  
Super Admin만 오버라이드 가능하되, 사유 필수 입력 + audit_log 기록.

### Decision 7: 익명 SR 폐기 — 모든 SR은 식별된 사용자에서 발생

위젯은 호스트 페이지의 인증 컨텍스트를 short-lived JWT로 전달받는 방식만 지원한다. `WIDGET_SYSTEM_USER_ID` 단일 system user 패턴은 제거.

**근거:**
- actor 식별은 §3 거버넌스의 핵심 원칙. 익명 경로는 audit_log를 단일 actor로 오염시킴.
- 스팸/악용 추적 불가, rate limit 효과 저하.
- 공공기관(온프레미스)는 LDAP/SSO 기본, SaaS funnel 모델에서는 가입이 시작점 — 익명 경로 비즈니스 가치 없음.

구체 인증 흐름은 §8 P3.1, 보안 정책은 §13.3.1 참조.

### Decision 8: SaaS 포지셔닝 — Funnel

SaaS는 "체험판"이 아니라 Enterprise 전환을 위한 funnel이다. 데이터 한도는 funnel 압력 장치로 운영하며, 가입/활성/한도 임박/전환 각 단계의 메트릭과 인앱 UX를 갖춘다.

구체 단계와 메트릭은 §2.1.1 참조.

---

## 13. 온프레미스 폐쇄망 고려사항

### 13.1 외부 의존성 제거 목록

| 항목 | 현재 (SaaS/Figma) | 온프레미스 대안 |
|---|---|---|
| 폰트 CDN | Google Fonts / Pretendard CDN | 시스템 폰트 스택 (§4.2) |
| LLM API | 외부 OpenAI 호환 | Ollama 로컬 서버 |
| 이메일 | SES / SendGrid | 내부 SMTP 서버 |
| 지도/CDN | 해당 없음 | — |
| 외부 OAuth | Google/Kakao SSO | 내부 LDAP/AD |
| 이미지 CDN | S3 / CloudFront | MinIO 내부 |
| 패키지 레지스트리 | npm, Maven Central | 내부 Nexus 미러 (선택) |

### 13.2 설치 패키지 구성 (Docker Compose 기준)

```yaml
# docker-compose.yml (온프레미스 표준 구성)
services:
  frontend:
    image: danuri-frontend:latest
    ports: ["80:80", "443:443"]

  backend:
    image: danuri-backend:latest
    environment:
      - SPRING_PROFILES_ACTIVE=onpremise
      - DB_URL=jdbc:postgresql://postgres:5432/danuri
      - MINIO_URL=http://minio:9000
      - OLLAMA_URL=http://ollama:11434

  postgres:
    image: postgres:15-alpine
    volumes: ["pg_data:/var/lib/postgresql/data"]

  minio:
    image: minio/minio:latest
    volumes: ["minio_data:/data"]

  ollama:
    image: ollama/ollama:latest
    volumes: ["ollama_models:/root/.ollama"]
    # GPU 사용 시:
    # deploy:
    #   resources:
    #     reservations:
    #       devices:
    #         - capabilities: [gpu]

  redis:
    image: redis:7-alpine
```

### 13.3 보안 고려사항 (공공기관)

- **TLS:** 내부 CA 인증서 적용 (기관 표준)
- **비밀번호 정책:** 기관 규정 준수 (최소 8자, 대소문자+특수문자, 90일 만료)
- **세션:** 동시 세션 1개 제한 권장, 비활성 30분 자동 만료. JWT Access Token TTL은 비활성 만료보다 짧게(15분 → 5분으로 조정 권장) — TTL 모순 방지.
- **감사 로그:** 최소 5년 보존 (공공기관 전자문서법 기준). unknown-email 로그인 실패도 `SYSTEM_TENANT`로 기록(P2-1 fix).
- **API:** 내부망 IP 화이트리스트 적용 가능

#### 13.3.1 위젯 임베딩 보안

- **인증:** Decision 7에 따라 호스트 페이지가 발급한 short-lived JWT(10분)만 허용. 익명 SR 등록 경로 없음.
- **Rate limit:** 위젯 JWT의 user_id 단위 분당 60건, 시간당 1000건 (project 설정 오버라이드 가능). widget_key 단위 분당 600건, 시간당 10000건.
- **Origin allowlist:** widget_key별 허용 도메인 화이트리스트. CORS preflight + Referer 검증. 비허용 origin → 403.
- **키 회전:** widget_key 90일 자동 알림. 즉시 회전 시 grace period 24시간(이전 키 read-only).
- **본문 제한:** SR 제목 200자, 본문 5000자, HTML strip 후 저장. 첨부 메타데이터만 추출.
- **위젯 JS 무결성:** Subresource Integrity (SRI) 해시 제공.

#### 13.3.2 첨부파일 바이러스 스캔

- **인터페이스:** `AntivirusScanner.scan(InputStream) → ScanResult{clean | infected | error}`.
- **기본 구현:** `NoopScanner` (disabled). 운영자가 `application-onpremise.yml`에서 활성화.
- **권장 통합:** ClamAV (오픈소스, 폐쇄망 적합). 기관 표준 AV 제품 연동 가이드 별첨.
- **동작:**
  - `clean` → MinIO에 저장 + audit_log 기록.
  - `infected` → 422 응답 + 파일 즉시 폐기 + audit_log에 `ATTACHMENT_INFECTED` 기록 (actor, ticket_id, 파일명 해시).
  - `error` → SaaS는 차단(422), 온프레미스는 운영자 설정에 따라 차단 or 통과 + 알림.
- **스캔 시점:** 업로드 직후 동기 처리. 큰 파일은 비동기 스캔 + `pending_scan` 상태로 첨부 표시.

### 13.4 Ollama 모델 선택 가이드

| 모델 | 한국어 성능 | 메모리 요구 | 추천 환경 |
|---|---|---|---|
| Mistral 7B | 중 | 8GB RAM | 기본 구성 |
| Llama 3 8B | 중상 | 8GB RAM | 범용 추천 |
| Qwen 2.5 7B | 상 | 8GB RAM | 한국어 우선 추천 |
| Llama 3 70B | 최상 | 40GB+ | 고성능 서버 |
| Gemma 2 9B | 중상 | 10GB RAM | Google 계열 선호 시 |

> GPU 없는 환경에서는 CPU 추론 가능하나 응답 시간 ↑ (15~60초).  
> Layer 2는 비동기 처리이므로 사용자 체감 영향 최소화.

---

## 14. MVP 우선순위

부사장 리뷰 원칙: **"완벽한 ITIL4 한 번에 구현 불필요. 핵심 프로세스 먼저."**

> [UPDATED: 2026-05-31] 실제 구현 상태 반영. ✅ = 완료, ⬜ = 미구현, 🔧 = 스키마만 선행

### Phase 1 — 기반 (8주)

**백엔드**
- ✅ 인증 (로그인/JWT 15분/리프레시 7일/세션 만료 자동 갱신)
- ✅ SR 등록 (포털 위젯 익명 + 관리자 인증)
- ✅ SR 목록·상세 + 상태 전환 (new → assigned → in_progress → resolved → closed + 루프백)
- ✅ SR 댓글 (Append-only)
- ✅ 기본 감사 로그 (AuditService + AuditController, 페이지네이션)
- ✅ 사용자 목록 조회 (`GET /api/v1/users`)
- ✅ 프로젝트 목록 조회 (`GET /api/v1/projects`)
- ✅ 로그아웃 API (`POST /api/v1/auth/logout` — JWT jti denylist, V9 `token_denylist`)
- ✅ 회원가입 API (`POST /api/v1/auth/register` — global_role=general, 자동 로그인)
- ✅ 프로젝트 생성·멤버 초대 API (`POST /api/v1/projects`, `/{id}/members/invite`, 멤버 제거, 위젯 키 재발급, SaaS 무료티어 3프로젝트·10멤버 제한)
- ✅ Layer 1 AI 분류 (키워드 매핑 — V11, `/classify`, SR 생성 자동 적용)

**관리자 프론트엔드**
- ✅ 로그인 페이지 (JWT 발급 → sessionStorage)
- ✅ SR 인박스 (목록·필터·생성 모달)
- ✅ SR 상세 (상태 전환·댓글·이력)
- ✅ 감사 로그 화면 (페이지네이션·필터)
- ✅ 사용자 관리 화면 (실 API 연결)
- ✅ 프로젝트 관리 화면 (실 API 연결)
- ✅ 인증 가드 (미로그인 → /login 리디렉션)

### Phase 2 — 핵심 거버넌스 (6주)

**백엔드**
- ✅ 이중 위험 평가 (RiskMatrix 3×3, impact × urgency → CAB/ECAB 자동 라우팅)
- ✅ CAB/ECAB 승인·거절 프로세스 + 루프백 (`is_loopback = true`)
- ✅ 변경 상태 머신 11-state (plan → risk_assess → cab_pending → approved → in_work → in_test → deploying → closed + replan/rework)
- ✅ 데이터 불변성 DB 트리거 (V3/V4/V6 — sr_ticket, sr_status_log, audit_log)
- ✅ SR category 화이트리스트 검증 (FORBIDDEN_SR_CATEGORIES — '변경'/'change' 차단)
- ✅ SLA 스키마 (V8 — `sla_category_policy`, `sla_breached` 컬럼)
- ✅ SLA 기한(due_at) 자동 계산 로직 (`SlaService.computeDueAt` — SR 생성 시 카테고리×우선순위 정책 적용)
- ✅ SLA 위반 스케줄러 (`SlaBreachScheduler` — 기본 5분 주기, `sla_breached` 표시 + `SLA_BREACH` 감사로그)
- ⬜ SLA 응답 시간(response) 위반 추적 (최초 대응 기준 — 후속)
- ⬜ Layer 2 LLM 분류 (Ollama 연동)
- ⬜ 위젯 임베딩 JS

**관리자 프론트엔드**
- ✅ 변경 목록 (상태 필터·페이지네이션)
- ✅ 변경 상세 (위험도 평가·CAB 제출·승인/거절·작업로그·테스트 결과)

### Phase 3 — 대시보드·통계·부채 청산·SaaS funnel (6주)

**대시보드/통계**
- ⬜ 통합 대시보드 (KPI 집계 API + Figma 화면 연결)
- ⬜ SLA 추적 + 알림
- ⬜ 변경관리 대시보드
- ⬜ FAQ/지식베이스 관리
- ⬜ 월별 보고서

**부채 청산 (P1 승격 항목, §15)**
- ✅ P1-A: `ChangeService.assessRisk` 감사 detail 수정 (2026-05-31)
- ✅ P1-B: Testcontainers PG 전환 + INET 버그 수정 (2026-05-31)
- 🔶 P1-C: PG RLS(V10) + ArchUnit 가드 + Strategy 시임 완료, SaaS 활성화 배선 잔여 (2026-05-31)
- ✅ P1-D: 위젯 short-lived JWT 인증 모델 (Decision 7) (2026-05-31)

**SaaS funnel (Decision 8)**
- ⬜ 데모 프로젝트 자동 생성 + 시드 데이터 주입
- ⬜ 데모 1-click 리셋 (영업용)
- ⬜ funnel 메트릭: `tenant.signup_total`, `first_sr_at`, `retention_days_remaining`, `upgrade_inquiry_total`
- ⬜ 한도 임박 인앱 알림(30/60/80일) + Enterprise 문의 CTA
- ⬜ 데이터 export 발급

**보안/관찰가능성**
- ⬜ 위젯 보안 정책 구현 (§13.3.1 — rate limit, origin allowlist, 키 회전)
- ⬜ 첨부 AV 인터페이스 + ClamAV 통합 가이드 (§13.3.2)
- ⬜ Prometheus 메트릭: `cab_routing_distribution`, `ai_layer2_latency_p95`, LLM provider 에러율
- ⬜ 런북: Ollama down, MinIO down, RLS 정책 위반 알림
- ⬜ 인덱스 마이그레이션: `idx_audit_target`, `idx_sr_inbox`, `idx_sr_handler`

### 14.1 미구현 기능 현황 (2026-05-31 코드 감사)

> 메뉴·라우팅·백엔드 엔드포인트·프론트 연동 전수 대조 결과. ✅ 구현 · 🟡 부분 · ❌ 미구현

**백엔드 API 존재 (✅):** auth(login/register/logout/refresh), widget/session, sr(목록/생성/상세/상태/댓글),
changes(전체), projects(생성/멤버/위젯키), users(목록), audit, sla/policies(GET), dashboard(kpis/cab-pending/change-schedule),
activity, chat, notifications.

| # | 미구현 기능 | 영역 | 우선순위 | 상태 |
|---|---|---|---|---|
| F1 | 대시보드 3종 실 API 연동 (SR/SLA/변경 — 현재 정적 목업) | 프론트 | P1 | ❌ |
| F2 | Layer 1 키워드 AI 분류 (룰 매핑 + 담당자 추천) | 백엔드 | P1 | ✅ (2026-05-31, V11 + `/classify` API, SR 생성 자동 적용) |
| F3 | Layer 2 LLM 분류 (Ollama/외부 API `/classify`) | 백엔드 | P2 | ❌ |
| F4 | FAQ/지식베이스 (백엔드 전무 + 연동) | 풀스택 | P2 | ✅ 백엔드 (2026-05-31, V12 + `/faqs` CRUD·검색·조회수). 프론트 연동 잔여 |
| F5 | 회원 관리 심화 (등록·CSV 일괄·역할변경·비밀번호 재설정·세션) | 백엔드 | P2 | ✅ 대부분 (2026-05-31, 등록·역할변경·CSV·관리자 비번재설정). 세션 관리(동시세션 제한)는 세션 저장소 필요 — 잔여 |
| F6 | 프로젝트 설정 (SLA설정·포털정책·알림정책·권한매핑) | 백엔드 | P2 | 🔶 권한매핑 완료 (2026-05-31, `PATCH /projects/{id}/members/{userId}/role`). SLA설정·포털정책·알림정책은 신규 테이블 필요 — 잔여 |
| F7 | SLA 정책 CRUD + 응답시간(response) 위반 추적 + 월별 보고서 | 백엔드 | P3 | ❌ |
| F8 | 환경설정 저장 (공통코드·롤백·키워드·LLM·결재선) | 풀스택 | P3 | ❌ |
| F9 | 알림 설정 (채널·템플릿·발송규칙) | 백엔드 | P3 | ❌ |
| F10 | 첨부파일 업로드/MinIO/AV 스캔 (§13.3.2) | 백엔드 | P2 | ❌ |
| F11 | SR 담당자 배정 전용 API (`PATCH /sr/{id}/assign`) | 백엔드 | P3 | ✅ (2026-05-31, 테넌트 검증 + 신규→담당지정 전환) |
| F12 | 연동 관리 (SSO/LDAP·API키·Webhook) | 백엔드 | P4 | ❌ |
| F13 | SaaS 테넌트 관리 (슈퍼어드민) + funnel (Decision 8) | 풀스택 | P4 | ❌ |
| F14 | 위젯 origin allowlist + rate limit (§13.3.1) | 백엔드 | P2 | ❌ |

### Phase 4 — 엔터프라이즈 (별도 일정)

- ⬜ LDAP/AD 연동
- ⬜ 멀티 승인선 템플릿
- ⬜ 고급 분류 정확도 통계
- ⬜ SaaS 테넌트 관리 (슈퍼 어드민)
- ⬜ 데이터 내보내기 (CSV/Excel)
- ⬜ API 키 관리 (외부 시스템 연동)

---

## 15. 알려진 미해결 이슈

> [UPDATED: 2026-05-31] CEO/Eng 리뷰 결과 P2-2, P2-4를 **P1으로 승격** (다음 스프린트 청산).

| ID | 심각도 | 영역 | 설명 | 상태 |
|----|--------|------|------|------|
| P2-1 | 보안 | AuditService | `auditLoginFailure(..., null)` 시 tenantId == null이면 로그 미기록 — unknown-email 실패 누락 | ✅ 수정됨 (2026-05-31, 기본 테넌트 폴백) |
| **P1-A** (구 P2-2) | 품질 | ChangeService | `assessRisk()` 감사 detail에 `impact` 키에 routing 값이 잘못 매핑됨 (`Map.of("impact", routing, "routing", routing)`) — `ChangeService.java:119`에서 코드 확인됨. 거버넌스 핵심인 이중 위험 평가의 감사 추적 손상. | ✅ 수정됨 (2026-05-31, `impactLevel`/`urgencyLevel`/`routing` 정확 기록) |
| P2-3 | 운영 | SLA | `due_at` 자동 계산·위반 스케줄러 없음 — 스키마(V8)만 선행 | ✅ 구현됨 (2026-05-31, `SlaService`/`SlaBreachScheduler`) |
| **P1-B** (구 P2-4) | 테스트 | H2 vs PG | 통합 테스트는 H2 + Hibernate DDL. PG 전용 DB 트리거(불변성)·JSONB·INET·RLS 정책 검증 불가 — 거버넌스 핵심이 프로덕션에서만 검증됨. Testcontainers 전환 필수. | ✅ Testcontainers PG 전환 (2026-05-31). 실제 Flyway(V1~V9) 적용, IT는 `disabledWithoutDocker`로 스킵 가드. **전환 중 INET 버그 발견·수정**: `audit_log.ip_address`(INET)에 String 바인딩 실패 → Hikari `stringtype=unspecified` 추가(프로덕션 영향). 로컬 Docker Desktop 29.x ↔ docker-java 3.3.6 호환 이슈로 IT 실행은 호환 Docker/CI 필요 (README 참조). |
| P2-5 | 문서 | Agent C | `AGENT_C_REPORT.md` §발견이슈 #1 (category 미구현)은 현재 코드 기준 오류 — 이미 구현됨 | ✅ 보고서 수정됨 |
| **P1-C** | 아키 | 멀티테넌시 | 현재 Specification 수동 tenantId 필터 — 신규 Repository 메서드 누락 시 silent cross-tenant 누출. §3.4 Strategy + Hibernate Filter + RLS + ArchUnit으로 전환. | 🔶 진행 중 (2026-05-31): ✅ PG RLS(V10, 7개 테이블 — docker로 격리 검증), ✅ 빌드 가드(`TenantIsolationArchTest` + `@CrossTenant`), ✅ `MultiTenancyStrategy` 시임(Single/Saas). **잔여:** SaaS 활성화 배선 — non-owner DB 역할 접속 + 트랜잭션별 `set_config('app.current_tenant',…)` 호출(SaasTenantStrategy), Hibernate Filter는 RLS로 대체. |
| **P1-D** | 보안 | 위젯 | `WIDGET_SYSTEM_USER_ID` 단일 actor 패턴 — Decision 7에 따라 short-lived JWT 인증으로 교체. | ✅ 구현 (2026-05-31): `POST /widget/session`(10분 JWT) + 호스트 user_id→결정적 DANURI 사용자 매핑, 익명 system user·익명 POST /sr 경로 제거, 위젯 토큰은 바인딩 프로젝트로만 등록. **잔여:** §13.3.1 위젯 origin allowlist·rate limit (CORS 교차출처 POST /sr). |

---

*이 문서는 개발 진행에 따라 지속적으로 업데이트한다.*  
*각 섹션 하단에 `[UPDATED: YYYY-MM-DD]` 태그로 수정 이력 명시.*
