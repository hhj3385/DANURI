-- FAQ / 지식베이스 (MASTER_SPEC §8 화면 13, F4). 티켓과 달리 편집 가능한 지식 콘텐츠.
CREATE TABLE faq (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id    UUID NOT NULL REFERENCES tenant(id),
    category     VARCHAR(50),
    question     TEXT NOT NULL,
    answer       TEXT NOT NULL,
    published    BOOLEAN NOT NULL DEFAULT true,   -- 포털 검색 노출 여부
    view_count   INT NOT NULL DEFAULT 0,
    created_by   UUID REFERENCES users(id),
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_faq_tenant ON faq(tenant_id);
CREATE INDEX idx_faq_tenant_published ON faq(tenant_id, published);

-- 기본 FAQ 시드
INSERT INTO faq (id, tenant_id, category, question, answer)
SELECT gen_random_uuid(), t.id, f.category, f.question, f.answer
FROM tenant t
CROSS JOIN (VALUES
    ('계정/권한', '비밀번호를 잊어버렸어요. 어떻게 재설정하나요?', '로그인 화면의 "비밀번호 찾기"를 통해 등록된 이메일로 재설정 링크를 받을 수 있습니다. 폐쇄망 환경에서는 관리자에게 초기화를 요청하세요.'),
    ('장애', '시스템 접속이 안 됩니다.', '네트워크 연결을 확인한 뒤에도 접속이 안 되면 장애로 SR을 등록해 주세요. 긴급 장애는 담당자에게 즉시 통보됩니다.'),
    ('일반', 'SR 처리 상태는 어디서 확인하나요?', '고객 포털의 "내 요청" 탭에서 접수한 SR의 처리 상태와 이력을 실시간으로 확인할 수 있습니다.')
) AS f(category, question, answer)
ON CONFLICT DO NOTHING;

-- 멀티테넌시 RLS (V10 동일 안전 정책)
ALTER TABLE faq ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON faq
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
