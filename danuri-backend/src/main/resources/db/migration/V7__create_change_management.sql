-- 롤백 체크리스트 템플릿
CREATE TABLE rollback_template (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id       UUID NOT NULL REFERENCES tenant(id),
    name            VARCHAR(200) NOT NULL,
    steps           JSONB NOT NULL DEFAULT '[]',
    is_mandatory    BOOLEAN NOT NULL DEFAULT false,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 변경 요청
CREATE TABLE change_request (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id           UUID NOT NULL REFERENCES tenant(id),
    project_id          UUID NOT NULL REFERENCES project(id),
    change_no           VARCHAR(30) NOT NULL UNIQUE,
    title               TEXT NOT NULL,
    description         TEXT NOT NULL,
    change_type         VARCHAR(100) NOT NULL,
    impact_level        VARCHAR(10),
    urgency_level       VARCHAR(10),
    risk_routing        VARCHAR(10),
    risk_override_by    UUID REFERENCES users(id),
    risk_override_reason TEXT,
    planned_start_at    TIMESTAMPTZ,
    planned_end_at      TIMESTAMPTZ,
    rollback_plan       TEXT,
    rollback_template_id UUID REFERENCES rollback_template(id),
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

CREATE INDEX idx_change_status_log_change ON change_status_log(change_id);

-- 변경 작업 로그 (append-only)
CREATE TABLE work_log (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    change_id   UUID NOT NULL REFERENCES change_request(id),
    author_id   UUID NOT NULL REFERENCES users(id),
    content     TEXT NOT NULL,
    log_type    VARCHAR(20) NOT NULL DEFAULT 'work',
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_work_log_change ON work_log(change_id);

-- CAB 세션 (승인 요청)
CREATE TABLE cab_session (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    change_id       UUID NOT NULL REFERENCES change_request(id),
    board_type      VARCHAR(10) NOT NULL,
    status          VARCHAR(20) NOT NULL DEFAULT 'pending',
    decided_at      TIMESTAMPTZ,
    decided_by      UUID REFERENCES users(id),
    decision_reason TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_cab_session_change ON cab_session(change_id);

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
