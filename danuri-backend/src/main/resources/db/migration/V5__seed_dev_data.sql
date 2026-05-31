-- Dev seed: admin@danuri.local / password
INSERT INTO tenant (id, code, name, plan)
VALUES ('11111111-1111-1111-1111-111111111111', 'danuri-nia', 'DANURI NIA', 'enterprise');

INSERT INTO users (id, tenant_id, email, password_hash, global_role, display_name)
VALUES (
    '22222222-2222-2222-2222-222222222222',
    '11111111-1111-1111-1111-111111111111',
    'admin@danuri.local',
    '$2a$10$N9qo8uLOickgx2ZMRZo5eIjZAgcgl7cy6aDrXGhtbeTLbmI9Sryau',
    'internal',
    '관리자'
);

INSERT INTO sla_policy (id, tenant_id, name)
VALUES ('33333333-3333-3333-3333-333333333333', '11111111-1111-1111-1111-111111111111', 'Default SLA');

INSERT INTO project (id, tenant_id, code, name, widget_key, sla_policy_id)
VALUES (
    '44444444-4444-4444-4444-444444444444',
    '11111111-1111-1111-1111-111111111111',
    'NIA-NSDP',
    '국가데이터 인프라',
    'dev-widget-key-change-in-production',
    '33333333-3333-3333-3333-333333333333'
);

INSERT INTO users (id, tenant_id, email, password_hash, global_role, display_name)
VALUES (
    '55555555-5555-5555-5555-555555555555',
    '11111111-1111-1111-1111-111111111111',
    'widget@system.local',
    NULL,
    'general',
    '위젯 시스템'
);

INSERT INTO project_member (project_id, user_id, local_role)
VALUES ('44444444-4444-4444-4444-444444444444', '22222222-2222-2222-2222-222222222222', 'project_owner');
