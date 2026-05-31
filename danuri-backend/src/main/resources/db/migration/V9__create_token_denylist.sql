-- 로그아웃된 JWT(jti) 무효화 목록. Stateless 토큰 강제 만료용.
CREATE TABLE token_denylist (
    jti         VARCHAR(64) PRIMARY KEY,
    expires_at  TIMESTAMPTZ NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_token_denylist_expires ON token_denylist (expires_at);
