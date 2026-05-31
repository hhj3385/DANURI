CREATE TABLE sla_policy (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id           UUID NOT NULL REFERENCES tenant(id),
    name                VARCHAR(200) NOT NULL,
    response_minutes    INTEGER NOT NULL DEFAULT 240,
    resolution_minutes  INTEGER NOT NULL DEFAULT 1440,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE project (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id       UUID NOT NULL REFERENCES tenant(id),
    code            VARCHAR(50) NOT NULL,
    name            VARCHAR(200) NOT NULL,
    widget_key      VARCHAR(64) UNIQUE,
    sla_policy_id   UUID REFERENCES sla_policy(id),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (tenant_id, code)
);

CREATE INDEX idx_project_tenant ON project (tenant_id);

CREATE TABLE project_member (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id    UUID NOT NULL REFERENCES project(id),
    user_id       UUID NOT NULL REFERENCES users(id),
    local_role    VARCHAR(30) NOT NULL,
    invited_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    invited_by    UUID REFERENCES users(id),
    UNIQUE (project_id, user_id)
);

CREATE INDEX idx_project_member_project ON project_member (project_id);
CREATE INDEX idx_project_member_user ON project_member (user_id);
