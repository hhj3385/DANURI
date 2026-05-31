-- 멀티테넌시 방어선: PostgreSQL Row-Level Security (MASTER_SPEC §3.4)
--
-- 안전 설계:
--  * 정책은 app.current_tenant 세션 변수가 설정된 경우에만 필터링한다.
--    미설정(NULL/빈문자열)이면 전체 허용 → 온프레미스(단일 테넌트, GUC 미설정)와
--    Flyway/통합테스트(테이블 소유자 접속)에 무영향.
--  * ENABLE(미FORCE)이므로 테이블 소유자는 RLS를 우회한다. SaaS에서 실제 강제하려면
--    애플리케이션이 전용 non-owner 역할로 접속하고 SaasTenantStrategy가 GUC를 설정한다.
--
-- 대상: tenant_id 컬럼을 직접 가진 테넌트 스코프 테이블.

DO $$
DECLARE
    t TEXT;
    tenant_tables TEXT[] := ARRAY[
        'users', 'project', 'sla_policy', 'sr_ticket',
        'change_request', 'audit_log', 'sla_category_policy'
    ];
BEGIN
    FOREACH t IN ARRAY tenant_tables LOOP
        EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
        EXECUTE format($f$
            CREATE POLICY tenant_isolation ON %I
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
            )
        $f$, t);
    END LOOP;
END $$;
