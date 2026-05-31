-- 알림
CREATE TABLE notification (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id   UUID NOT NULL REFERENCES tenant(id),
    user_id     UUID NOT NULL REFERENCES users(id),
    type        VARCHAR(20) NOT NULL,         -- task | system | chat
    title       VARCHAR(200) NOT NULL,
    content     TEXT NOT NULL,
    target_type VARCHAR(50),
    target_id   UUID,
    read_at     TIMESTAMPTZ,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_notification_user_created ON notification (user_id, created_at DESC);
CREATE INDEX idx_notification_tenant ON notification (tenant_id);

-- 채팅방 (SR 티켓 또는 CHG 변경요청 단위)
CREATE TABLE chat_room (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id     UUID NOT NULL REFERENCES tenant(id),
    project_id    UUID NOT NULL REFERENCES project(id),
    ticket_id     UUID REFERENCES sr_ticket(id),
    change_id     UUID REFERENCES change_request(id),
    name          VARCHAR(200) NOT NULL,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_chat_room_tenant ON chat_room (tenant_id);
CREATE INDEX idx_chat_room_ticket ON chat_room (ticket_id);

CREATE TABLE chat_room_member (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    room_id      UUID NOT NULL REFERENCES chat_room(id) ON DELETE CASCADE,
    user_id      UUID NOT NULL REFERENCES users(id),
    pinned       BOOLEAN NOT NULL DEFAULT false,
    last_read_at TIMESTAMPTZ,
    joined_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (room_id, user_id)
);
CREATE INDEX idx_chat_room_member_user ON chat_room_member (user_id);

CREATE TABLE chat_message (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    room_id      UUID NOT NULL REFERENCES chat_room(id) ON DELETE CASCADE,
    sender_id    UUID REFERENCES users(id),   -- NULL = 시스템 메시지
    content      TEXT NOT NULL,
    is_system    BOOLEAN NOT NULL DEFAULT false,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_chat_message_room_created ON chat_message (room_id, created_at);

-- 시드: 추가 사용자 5명 (전원 비밀번호 = "password")
-- bcrypt hash: $2b$10$Hna7xWVihMGoNZhBamB6UOwya33jDSGR5QG4S0ftjI5rPK4LrNgxW
INSERT INTO users (id, tenant_id, email, password_hash, global_role, display_name) VALUES
  ('a0000001-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111',
   'kimcs@danuri.local',  '$2b$10$Hna7xWVihMGoNZhBamB6UOwya33jDSGR5QG4S0ftjI5rPK4LrNgxW', 'internal', '김철수'),
  ('a0000002-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111',
   'leeyh@danuri.local',  '$2b$10$Hna7xWVihMGoNZhBamB6UOwya33jDSGR5QG4S0ftjI5rPK4LrNgxW', 'internal', '이영희'),
  ('a0000003-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111111',
   'parkms@danuri.local', '$2b$10$Hna7xWVihMGoNZhBamB6UOwya33jDSGR5QG4S0ftjI5rPK4LrNgxW', 'internal', '박민수'),
  ('a0000004-0000-0000-0000-000000000004', '11111111-1111-1111-1111-111111111111',
   'jungsj@danuri.local', '$2b$10$Hna7xWVihMGoNZhBamB6UOwya33jDSGR5QG4S0ftjI5rPK4LrNgxW', 'internal', '정수진'),
  ('a0000005-0000-0000-0000-000000000005', '11111111-1111-1111-1111-111111111111',
   'choijh@danuri.local', '$2b$10$Hna7xWVihMGoNZhBamB6UOwya33jDSGR5QG4S0ftjI5rPK4LrNgxW', 'internal', '최지현');

-- 프로젝트 멤버 등록
INSERT INTO project_member (project_id, user_id, local_role) VALUES
  ('44444444-4444-4444-4444-444444444444', 'a0000001-0000-0000-0000-000000000001', 'handler'),
  ('44444444-4444-4444-4444-444444444444', 'a0000002-0000-0000-0000-000000000002', 'handler'),
  ('44444444-4444-4444-4444-444444444444', 'a0000003-0000-0000-0000-000000000003', 'handler'),
  ('44444444-4444-4444-4444-444444444444', 'a0000004-0000-0000-0000-000000000004', 'project_owner'),
  ('44444444-4444-4444-4444-444444444444', 'a0000005-0000-0000-0000-000000000005', 'handler');
