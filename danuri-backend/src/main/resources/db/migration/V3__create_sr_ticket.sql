CREATE TABLE sr_ticket (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id       UUID NOT NULL REFERENCES tenant(id),
    project_id      UUID NOT NULL REFERENCES project(id),
    ticket_no       VARCHAR(30) NOT NULL UNIQUE,
    title           TEXT NOT NULL,
    description     TEXT NOT NULL,
    category        VARCHAR(50) NOT NULL,
    sub_category    VARCHAR(100),
    priority        VARCHAR(10) NOT NULL DEFAULT 'medium',
    status          VARCHAR(30) NOT NULL DEFAULT 'new',
    requestor_id    UUID NOT NULL REFERENCES users(id),
    handler_id      UUID REFERENCES users(id),
    ai_confidence   NUMERIC(4, 3),
    ai_layer_used   SMALLINT,
    source          VARCHAR(20) NOT NULL DEFAULT 'portal',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    closed_at       TIMESTAMPTZ,
    due_at          TIMESTAMPTZ
);

CREATE INDEX idx_sr_ticket_project ON sr_ticket (project_id);
CREATE INDEX idx_sr_ticket_tenant ON sr_ticket (tenant_id);
CREATE INDEX idx_sr_ticket_status ON sr_ticket (status);
CREATE INDEX idx_sr_ticket_handler ON sr_ticket (handler_id);

CREATE TABLE ticket_status_log (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ticket_id   UUID NOT NULL REFERENCES sr_ticket(id),
    from_status VARCHAR(30),
    to_status   VARCHAR(30) NOT NULL,
    changed_by  UUID NOT NULL REFERENCES users(id),
    reason      TEXT,
    is_loopback BOOLEAN NOT NULL DEFAULT false,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_ticket_status_log_ticket ON ticket_status_log (ticket_id);

CREATE TABLE ticket_comment (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ticket_id   UUID NOT NULL REFERENCES sr_ticket(id),
    author_id   UUID NOT NULL REFERENCES users(id),
    content     TEXT NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_ticket_comment_ticket ON ticket_comment (ticket_id);

CREATE TABLE ticket_attachment (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ticket_id   UUID NOT NULL REFERENCES sr_ticket(id),
    file_name   VARCHAR(500) NOT NULL,
    file_path   TEXT NOT NULL,
    file_size   BIGINT,
    uploaded_by UUID NOT NULL REFERENCES users(id),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_ticket_attachment_ticket ON ticket_attachment (ticket_id);

CREATE OR REPLACE FUNCTION prevent_sr_ticket_update()
RETURNS TRIGGER AS $$
BEGIN
    IF OLD.title IS DISTINCT FROM NEW.title OR
       OLD.description IS DISTINCT FROM NEW.description OR
       OLD.category IS DISTINCT FROM NEW.category THEN
        RAISE EXCEPTION 'SR ticket immutable fields cannot be modified';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_sr_ticket_immutable
    BEFORE UPDATE ON sr_ticket
    FOR EACH ROW
    EXECUTE FUNCTION prevent_sr_ticket_update();

CREATE SEQUENCE sr_ticket_seq START 1;
