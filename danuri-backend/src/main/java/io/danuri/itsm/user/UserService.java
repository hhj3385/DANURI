package io.danuri.itsm.user;

import io.danuri.itsm.audit.AuditService;
import io.danuri.itsm.common.TenantContext;
import io.danuri.itsm.common.exception.BusinessException;
import io.danuri.itsm.user.dto.BulkImportReport;
import io.danuri.itsm.user.dto.UserCreateRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class UserService {

    static final Set<String> ALLOWED_GLOBAL_ROLES =
            Set.of("super_admin", "internal", "customer", "general");

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuditService auditService;

    public User getById(UUID userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> BusinessException.notFound("USER_NOT_FOUND", "사용자를 찾을 수 없습니다."));
        assertTenant(user.getTenantId());
        return user;
    }

    public List<User> listForTenant() {
        UUID tenantId = requireTenantId();
        return userRepository.findByTenantId(tenantId);
    }

    public User findByEmailForLogin(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> BusinessException.unauthorized("INVALID_CREDENTIALS", "이메일 또는 비밀번호가 올바르지 않습니다."));
    }

    @Transactional
    public User create(UserCreateRequest request) {
        UUID tenantId = requireTenantId();
        String role = validateRole(request.getGlobalRole());
        userRepository.findByEmailAndTenantId(request.getEmail(), tenantId).ifPresent(u -> {
            throw BusinessException.badRequest("EMAIL_ALREADY_EXISTS", "이미 가입된 이메일입니다.");
        });

        User user = buildUser(tenantId, request.getEmail(), request.getDisplayName(), role,
                request.getPassword());
        userRepository.save(user);
        auditService.log("USER_CREATE", "USER", user.getId(), Map.of("email", user.getEmail(), "role", role));
        return user;
    }

    @Transactional
    public User changeGlobalRole(UUID userId, String globalRole) {
        String role = validateRole(globalRole);
        User user = getById(userId);
        String from = user.getGlobalRole();
        user.setGlobalRole(role);
        userRepository.save(user);
        auditService.log("USER_ROLE_CHANGE", "USER", user.getId(), Map.of("from", from, "to", role));
        return user;
    }

    @Transactional
    public void resetPassword(UUID userId, String newPassword) {
        User user = getById(userId);
        if (newPassword == null || newPassword.length() < 8) {
            throw BusinessException.badRequest("WEAK_PASSWORD", "비밀번호는 최소 8자 이상이어야 합니다.");
        }
        user.setPasswordHash(passwordEncoder.encode(newPassword));
        user.setAuthProvider("local");
        userRepository.save(user);
        auditService.log("USER_PASSWORD_RESET", "USER", user.getId(), Map.of());
    }

    /** CSV 일괄 등록. 각 줄: email,displayName,role */
    @Transactional
    public BulkImportReport bulkImport(String csv) {
        UUID tenantId = requireTenantId();
        if (csv == null || csv.isBlank()) {
            throw BusinessException.badRequest("EMPTY_CSV", "CSV 내용이 비어 있습니다.");
        }
        int created = 0;
        int skipped = 0;
        List<String> errors = new java.util.ArrayList<>();

        String[] lines = csv.replace("\r\n", "\n").split("\n");
        for (int i = 0; i < lines.length; i++) {
            String line = lines[i].trim();
            if (line.isEmpty()) {
                continue;
            }
            // 헤더 스킵
            if (i == 0 && line.toLowerCase().startsWith("email")) {
                continue;
            }
            String[] cols = line.split(",");
            if (cols.length < 3) {
                errors.add("라인 " + (i + 1) + ": 컬럼 부족 (email,displayName,role 필요)");
                continue;
            }
            String email = cols[0].trim();
            String displayName = cols[1].trim();
            String role = cols[2].trim();
            if (!ALLOWED_GLOBAL_ROLES.contains(role)) {
                errors.add("라인 " + (i + 1) + ": 유효하지 않은 역할 '" + role + "'");
                continue;
            }
            if (userRepository.findByEmailAndTenantId(email, tenantId).isPresent()) {
                skipped++;
                continue;
            }
            User user = buildUser(tenantId, email, displayName, role, null);
            userRepository.save(user);
            created++;
        }
        auditService.log("USER_BULK_IMPORT", "USER", null,
                Map.of("created", created, "skipped", skipped, "errors", errors.size()));
        return new BulkImportReport(created, skipped, errors);
    }

    private User buildUser(UUID tenantId, String email, String displayName, String role, String password) {
        User user = new User();
        user.setId(UUID.randomUUID());
        user.setTenantId(tenantId);
        user.setEmail(email);
        user.setPasswordHash(password != null && !password.isBlank() ? passwordEncoder.encode(password) : null);
        user.setGlobalRole(role);
        user.setDisplayName(displayName);
        user.setAuthProvider("local");
        user.setCreatedAt(Instant.now());
        user.setActive(true);
        return user;
    }

    private String validateRole(String role) {
        if (role == null || !ALLOWED_GLOBAL_ROLES.contains(role)) {
            throw BusinessException.badRequest("INVALID_ROLE", "유효하지 않은 시스템 역할입니다.");
        }
        return role;
    }

    private void assertTenant(UUID tenantId) {
        UUID ctx = TenantContext.getTenantId();
        if (ctx != null && !ctx.equals(tenantId)) {
            throw BusinessException.forbidden("TENANT_MISMATCH", "테넌트 접근 권한이 없습니다.");
        }
    }

    private UUID requireTenantId() {
        UUID tenantId = TenantContext.getTenantId();
        if (tenantId == null) {
            throw BusinessException.unauthorized("UNAUTHORIZED", "인증이 필요합니다.");
        }
        return tenantId;
    }
}
