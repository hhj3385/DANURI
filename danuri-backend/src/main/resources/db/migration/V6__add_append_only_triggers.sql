-- ticket_status_log: INSERT-only enforcement
CREATE OR REPLACE FUNCTION prevent_status_log_mutation()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION 'ticket_status_log is append-only: UPDATE/DELETE not allowed';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_ticket_status_log_no_update
    BEFORE UPDATE ON ticket_status_log
    FOR EACH ROW
    EXECUTE FUNCTION prevent_status_log_mutation();

CREATE TRIGGER trg_ticket_status_log_no_delete
    BEFORE DELETE ON ticket_status_log
    FOR EACH ROW
    EXECUTE FUNCTION prevent_status_log_mutation();

-- ticket_comment: INSERT-only enforcement
CREATE OR REPLACE FUNCTION prevent_comment_mutation()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION 'ticket_comment is append-only: UPDATE/DELETE not allowed';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_ticket_comment_no_update
    BEFORE UPDATE ON ticket_comment
    FOR EACH ROW
    EXECUTE FUNCTION prevent_comment_mutation();

CREATE TRIGGER trg_ticket_comment_no_delete
    BEFORE DELETE ON ticket_comment
    FOR EACH ROW
    EXECUTE FUNCTION prevent_comment_mutation();
