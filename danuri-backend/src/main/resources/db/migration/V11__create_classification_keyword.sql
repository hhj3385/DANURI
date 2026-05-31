-- Layer 1 AI 분류: 키워드 → 카테고리/담당자 매핑 룰 (MASTER_SPEC §4.4 Layer 1, §8 P3.2)
CREATE TABLE classification_keyword (
    id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id            UUID NOT NULL REFERENCES tenant(id),
    keyword              VARCHAR(100) NOT NULL,
    category             VARCHAR(50) NOT NULL,          -- 서비스 요청|장애|문의|점검|보안
    sub_category         VARCHAR(100),
    suggested_handler_id UUID REFERENCES users(id),
    priority             INT NOT NULL DEFAULT 100,      -- 낮을수록 우선 매칭
    created_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_classification_keyword_tenant ON classification_keyword(tenant_id);

-- 기본 룰 시드 (각 테넌트 × 키워드)
INSERT INTO classification_keyword (id, tenant_id, keyword, category, priority)
SELECT gen_random_uuid(), t.id, k.keyword, k.category, k.priority
FROM tenant t
CROSS JOIN (VALUES
    ('해킹', '보안', 10), ('바이러스', '보안', 10), ('악성코드', '보안', 10), ('유출', '보안', 10), ('침해', '보안', 10),
    ('장애', '장애', 20), ('다운', '장애', 20), ('접속 안', '장애', 20), ('먹통', '장애', 20), ('오류', '장애', 25),
    ('점검', '점검', 30), ('백업', '점검', 30), ('패치', '점검', 30), ('업데이트', '점검', 35),
    ('권한', '서비스 요청', 40), ('계정 생성', '서비스 요청', 40), ('설치', '서비스 요청', 40), ('신청', '서비스 요청', 45),
    ('비밀번호', '문의', 50), ('방법', '문의', 55), ('문의', '문의', 55)
) AS k(keyword, category, priority)
ON CONFLICT DO NOTHING;

-- 멀티테넌시 RLS (V10과 동일 안전 정책 — GUC 미설정 시 전체 허용)
ALTER TABLE classification_keyword ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON classification_keyword
FOR ALL
USING (
    current_setting('app.current_tenant', true) IS NULL
    OR current_setting('app.current_tenant', true) = ''
    OR tenant_id = current_setting('app.current_tenant', true)::uuid
)
WITH CHECK (
    current_setting('app.current_tenant', true) IS NULL
    OR current_setting('app.current_tenant', true) = ''
    OR tenant_id = current_setting('app.current_tenant', true)::uuid
);
