-- 응답(response) SLA 추적 (F7). 해결(resolution) SLA는 V3/V8에서 처리됨.
ALTER TABLE sr_ticket ADD COLUMN IF NOT EXISTS response_due_at     TIMESTAMPTZ;
ALTER TABLE sr_ticket ADD COLUMN IF NOT EXISTS first_responded_at  TIMESTAMPTZ;
ALTER TABLE sr_ticket ADD COLUMN IF NOT EXISTS response_breached   BOOLEAN NOT NULL DEFAULT false;

-- 위반 스캔용 인덱스
CREATE INDEX IF NOT EXISTS idx_sr_ticket_response_due ON sr_ticket (response_due_at)
    WHERE first_responded_at IS NULL AND response_breached = false;
