package io.danuri.itsm.widget;

import io.danuri.itsm.audit.AuditService;
import io.danuri.itsm.auth.JwtProvider;
import io.danuri.itsm.common.TenantContext;
import io.danuri.itsm.common.exception.BusinessException;
import io.danuri.itsm.config.JwtConfig;
import io.danuri.itsm.project.Project;
import io.danuri.itsm.project.ProjectRepository;
import io.danuri.itsm.user.User;
import io.danuri.itsm.user.UserRepository;
import io.danuri.itsm.widget.dto.WidgetSessionRequest;
import io.danuri.itsm.widget.dto.WidgetSessionResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;

/**
 * 위젯 단기 세션 발급 (Decision 7).
 * 호스트가 식별한 사용자를 테넌트 내 결정적(deterministic) DANURI 사용자로 매핑하고,
 * 해당 사용자/프로젝트에 바인딩된 short-lived JWT를 발급한다. 익명 system user 없음.
 */
@Service
@RequiredArgsConstructor
public class WidgetService {

    private final ProjectRepository projectRepository;
    private final UserRepository userRepository;
    private final JwtProvider jwtProvider;
    private final JwtConfig jwtConfig;
    private final AuditService auditService;

    @Transactional
    public WidgetSessionResponse createSession(WidgetSessionRequest request) {
        Project project = projectRepository.findByWidgetKey(request.getWidgetKey())
                .orElseThrow(() -> BusinessException.unauthorized("INVALID_WIDGET_KEY", "위젯 키가 올바르지 않습니다."));

        UUID tenantId = project.getTenantId();
        User user = resolveWidgetUser(tenantId, project, request);

        String widgetJwt = jwtProvider.createWidgetToken(user.getId(), tenantId, project.getId());
        long expiresIn = jwtConfig.getWidgetExpiryMs() / 1000;

        TenantContext.setTenantId(tenantId);
        TenantContext.setUserId(user.getId());
        auditService.log("WIDGET_SESSION_ISSUE", "USER", user.getId(),
                Map.of("projectId", project.getId().toString()));

        return new WidgetSessionResponse(widgetJwt, expiresIn);
    }

    /** 호스트 user_id를 테넌트 내 결정적 DANURI 사용자로 매핑(없으면 생성). */
    private User resolveWidgetUser(UUID tenantId, Project project, WidgetSessionRequest request) {
        String email = ("widget:" + request.getUserId() + "@" + project.getCode()).toLowerCase();
        return userRepository.findByEmailAndTenantId(email, tenantId).orElseGet(() -> {
            User user = new User();
            user.setId(UUID.randomUUID());
            user.setTenantId(tenantId);
            user.setEmail(email);
            user.setPasswordHash(null);
            user.setGlobalRole("general");
            user.setDisplayName(request.getDisplayName() != null && !request.getDisplayName().isBlank()
                    ? request.getDisplayName() : "위젯 사용자");
            user.setAuthProvider("widget");
            user.setCreatedAt(Instant.now());
            user.setActive(true);
            return userRepository.save(user);
        });
    }
}
