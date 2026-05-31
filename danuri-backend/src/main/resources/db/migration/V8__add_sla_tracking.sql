-- sr_ticket에 SLA 위반 추적 필드 추가 (due_at은 V3에서 이미 생성됨)
ALTER TABLE sr_ticket ADD COLUMN IF NOT EXISTS sla_breached BOOLEAN NOT NULL DEFAULT false;

-- 카테고리 × 우선순위 기반 SLA 정책 테이블
-- (V2의 sla_policy는 프로젝트 레벨. 이 테이블은 유형별 목표값)
CREATE TABLE IF NOT EXISTS sla_category_policy (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id        UUID NOT NULL REFERENCES tenant(id),
    category         VARCHAR(100) NOT NULL,
    priority         VARCHAR(10) NOT NULL,
    resolution_hours INT NOT NULL,
    response_hours   INT NOT NULL,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (tenant_id, category, priority)
);

CREATE INDEX IF NOT EXISTS idx_sla_category_policy_tenant ON sla_category_policy(tenant_id);

-- 기본 SLA 정책 시드 (각 테넌트 × 카테고리 × 우선순위)
INSERT INTO sla_category_policy (id, tenant_id, category, priority, resolution_hours, response_hours)
SELECT gen_random_uuid(), t.id, cat.category, pri.priority, pri.resolution_hours, pri.response_hours
FROM tenant t
CROSS JOIN (VALUES
    ('장애'), ('서비스 요청'), ('문의'), ('점검'), ('보안')
) AS cat(category)
CROSS JOIN (VALUES
    ('high',   4,  1),
    ('medium', 24, 4),
    ('low',    72, 8)
) AS pri(priority, resolution_hours, response_hours)
ON CONFLICT DO NOTHING;
