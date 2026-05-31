package io.danuri.itsm.notification;

import io.danuri.itsm.common.ApiResponse;
import io.danuri.itsm.common.TenantContext;
import lombok.RequiredArgsConstructor;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationRepository repo;

    @GetMapping
    public ApiResponse<Map<String, Object>> list() {
        UUID userId = TenantContext.getUserId();
        UUID tenantId = TenantContext.getTenantId();
        List<NotificationDto> items = repo.findByUserIdAndTenantIdOrderByCreatedAtDesc(userId, tenantId).stream()
                .map(NotificationDto::from)
                .toList();
        long unread = repo.countByUserIdAndTenantIdAndReadAtIsNull(userId, tenantId);
        return ApiResponse.ok(Map.of("items", items, "unread", unread));
    }

    @PatchMapping("/{id}/read")
    @Transactional
    public ApiResponse<NotificationDto> markRead(@PathVariable UUID id) {
        UUID userId = TenantContext.getUserId();
        Notification n = repo.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new IllegalArgumentException("notification not found"));
        if (n.getReadAt() == null) {
            n.setReadAt(Instant.now());
        }
        return ApiResponse.ok(NotificationDto.from(n));
    }

    @PostMapping("/read-all")
    @Transactional
    public ApiResponse<Map<String, Object>> markAllRead() {
        UUID userId = TenantContext.getUserId();
        UUID tenantId = TenantContext.getTenantId();
        Instant now = Instant.now();
        List<Notification> unread = repo.findByUserIdAndTenantIdOrderByCreatedAtDesc(userId, tenantId).stream()
                .filter(n -> n.getReadAt() == null)
                .toList();
        unread.forEach(n -> n.setReadAt(now));
        return ApiResponse.ok(Map.of("marked", unread.size()));
    }

    public record NotificationDto(UUID id, String type, String title, String content,
                                  String targetType, UUID targetId, boolean read, Instant createdAt) {
        static NotificationDto from(Notification n) {
            return new NotificationDto(n.getId(), n.getType(), n.getTitle(), n.getContent(),
                    n.getTargetType(), n.getTargetId(), n.getReadAt() != null, n.getCreatedAt());
        }
    }
}
