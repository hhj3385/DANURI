package io.danuri.itsm.audit;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.danuri.itsm.common.ApiResponse;
import io.danuri.itsm.common.PageResponse;
import io.danuri.itsm.common.TenantContext;
import io.danuri.itsm.common.exception.BusinessException;
import io.danuri.itsm.user.User;
import io.danuri.itsm.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/v1/audit")
@RequiredArgsConstructor
public class AuditController {

    private final AuditLogRepository auditLogRepository;
    private final UserRepository userRepository;
    private final ObjectMapper objectMapper;

    @GetMapping
    public ApiResponse<PageResponse<AuditLogDto>> list(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "30") int size,
            @RequestParam(required = false) String action,
            @RequestParam(required = false) String targetType
    ) {
        UUID tenantId = TenantContext.getTenantId();
        if (tenantId == null) {
            throw BusinessException.unauthorized("UNAUTHORIZED", "인증이 필요합니다.");
        }
        var pageable = PageRequest.of(page, size);
        Page<AuditLog> logs;
        if (action != null && !action.isBlank() && targetType != null && !targetType.isBlank()) {
            logs = auditLogRepository.findByTenantIdAndActionAndTargetTypeOrderByCreatedAtDesc(tenantId, action, targetType, pageable);
        } else if (action != null && !action.isBlank()) {
            logs = auditLogRepository.findByTenantIdAndActionOrderByCreatedAtDesc(tenantId, action, pageable);
        } else if (targetType != null && !targetType.isBlank()) {
            logs = auditLogRepository.findByTenantIdAndTargetTypeOrderByCreatedAtDesc(tenantId, targetType, pageable);
        } else {
            logs = auditLogRepository.findByTenantIdOrderByCreatedAtDesc(tenantId, pageable);
        }

        // 사용자 이름 일괄 조회
        Set<UUID> actorIds = logs.getContent().stream()
                .filter(l -> l.getActorId() != null)
                .map(AuditLog::getActorId)
                .collect(Collectors.toSet());
        Map<UUID, String> userNames = userRepository.findAllById(actorIds).stream()
                .collect(Collectors.toMap(User::getId, User::getDisplayName));

        Page<AuditLogDto> dtos = logs.map(l -> toDto(l, userNames, objectMapper));
        return ApiResponse.ok(PageResponse.from(dtos));
    }

    private static AuditLogDto toDto(AuditLog log, Map<UUID, String> userNames, ObjectMapper mapper) {
        String actorName = log.getActorId() != null
                ? userNames.getOrDefault(log.getActorId(), log.getActorId().toString())
                : "시스템";
        String detailJson = null;
        if (log.getDetail() != null) {
            try {
                detailJson = mapper.writeValueAsString(log.getDetail());
            } catch (JsonProcessingException e) {
                detailJson = log.getDetail().toString();
            }
        }
        return new AuditLogDto(
                log.getId(),
                log.getActorId(),
                actorName,
                log.getAction(),
                log.getTargetType(),
                log.getTargetId(),
                detailJson,
                log.getIpAddress(),
                log.getCreatedAt()
        );
    }

    public record AuditLogDto(
            UUID id,
            UUID actorId,
            String actorName,
            String action,
            String targetType,
            UUID targetId,
            String detail,
            String ipAddress,
            Instant createdAt
    ) {}
}
