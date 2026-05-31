package io.danuri.itsm.chat;

import io.danuri.itsm.common.ApiResponse;
import io.danuri.itsm.common.TenantContext;
import io.danuri.itsm.user.User;
import io.danuri.itsm.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/chat")
@RequiredArgsConstructor
public class ChatController {

    private final ChatRoomRepository roomRepo;
    private final ChatRoomMemberRepository memberRepo;
    private final ChatMessageRepository messageRepo;
    private final UserRepository userRepo;

    @GetMapping("/rooms")
    public ApiResponse<List<RoomDto>> listRooms() {
        UUID userId = TenantContext.getUserId();
        UUID tenantId = TenantContext.getTenantId();

        List<ChatRoom> rooms = roomRepo.findRoomsForUser(tenantId, userId);
        List<RoomDto> dtos = rooms.stream().map(room -> {
            ChatRoomMember m = memberRepo.findByRoomIdAndUserId(room.getId(), userId).orElse(null);
            ChatMessage latest = messageRepo.findLatest(room.getId()).orElse(null);
            Instant since = m != null && m.getLastReadAt() != null ? m.getLastReadAt() : Instant.EPOCH;
            long unread = messageRepo.countByRoomIdAndCreatedAtAfter(room.getId(), since);
            return new RoomDto(
                    room.getId(),
                    room.getName(),
                    room.getProjectId(),
                    room.getTicketId(),
                    latest != null ? latest.getContent() : null,
                    latest != null ? latest.getCreatedAt() : room.getCreatedAt(),
                    unread,
                    m != null && m.isPinned()
            );
        }).toList();
        return ApiResponse.ok(dtos);
    }

    @GetMapping("/rooms/{id}/messages")
    public ApiResponse<List<MessageDto>> listMessages(@PathVariable UUID id) {
        UUID userId = TenantContext.getUserId();
        ensureMember(id, userId);
        List<ChatMessage> msgs = messageRepo.findByRoomIdOrderByCreatedAtAsc(id);
        // 발신자 표시 이름 조회
        Map<UUID, String> nameCache = new HashMap<>();
        List<MessageDto> dtos = msgs.stream().map(msg -> {
            String senderName;
            if (msg.isSystem() || msg.getSenderId() == null) {
                senderName = "시스템";
            } else {
                senderName = nameCache.computeIfAbsent(msg.getSenderId(),
                        sid -> userRepo.findById(sid).map(User::getDisplayName).orElse("알수없음"));
            }
            return new MessageDto(msg.getId(), msg.getSenderId(), senderName,
                    msg.getContent(), msg.isSystem(),
                    msg.getSenderId() != null && msg.getSenderId().equals(userId),
                    msg.getCreatedAt());
        }).toList();
        return ApiResponse.ok(dtos);
    }

    @PostMapping("/rooms/{id}/messages")
    @Transactional
    public ApiResponse<MessageDto> postMessage(@PathVariable UUID id, @RequestBody Map<String, String> body) {
        UUID userId = TenantContext.getUserId();
        ensureMember(id, userId);
        String content = body.get("content");
        if (content == null || content.isBlank()) {
            throw new IllegalArgumentException("content is required");
        }
        ChatMessage m = new ChatMessage();
        m.setRoomId(id);
        m.setSenderId(userId);
        m.setContent(content);
        m.setSystem(false);
        m.setCreatedAt(Instant.now().truncatedTo(ChronoUnit.MILLIS));
        messageRepo.save(m);
        String senderName = userRepo.findById(userId).map(User::getDisplayName).orElse("나");
        return ApiResponse.ok(new MessageDto(m.getId(), userId, senderName, content, false, true, m.getCreatedAt()));
    }

    @PostMapping("/rooms/{id}/read")
    @Transactional
    public ApiResponse<Map<String, Object>> markRead(@PathVariable UUID id) {
        UUID userId = TenantContext.getUserId();
        ChatRoomMember m = ensureMember(id, userId);
        m.setLastReadAt(Instant.now());
        return ApiResponse.ok(Map.of("ok", true));
    }

    private ChatRoomMember ensureMember(UUID roomId, UUID userId) {
        return memberRepo.findByRoomIdAndUserId(roomId, userId)
                .orElseThrow(() -> new IllegalArgumentException("not a member of this room"));
    }

    public record RoomDto(UUID id, String name, UUID projectId, UUID ticketId,
                          String lastMessage, Instant lastMessageAt, long unreadCount, boolean pinned) {}

    public record MessageDto(UUID id, UUID senderId, String senderName,
                             String content, boolean system, boolean me, Instant createdAt) {}
}
