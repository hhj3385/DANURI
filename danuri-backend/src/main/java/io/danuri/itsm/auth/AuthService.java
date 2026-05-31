package io.danuri.itsm.auth;

import io.danuri.itsm.audit.AuditService;
import io.danuri.itsm.auth.dto.LoginRequest;
import io.danuri.itsm.auth.dto.LoginResponse;
import io.danuri.itsm.auth.dto.LogoutRequest;
import io.danuri.itsm.auth.dto.RefreshRequest;
import io.danuri.itsm.auth.dto.RegisterRequest;
import io.danuri.itsm.common.TenantContext;
import io.danuri.itsm.common.exception.BusinessException;
import io.danuri.itsm.tenant.Tenant;
import io.danuri.itsm.tenant.TenantRepository;
import io.danuri.itsm.user.User;
import io.danuri.itsm.user.UserRepository;
import io.jsonwebtoken.Claims;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final TenantRepository tenantRepository;
    private final TokenDenylistRepository tokenDenylistRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtProvider jwtProvider;
    private final AuditService auditService;

    /** 단일 테넌트(온프레미스) 또는 회원가입 기본 테넌트 코드. SaaS는 X-Tenant-ID로 오버라이드. */
    @Value("${app.default-tenant-code:danuri-nia}")
    private String defaultTenantCode;

    @Transactional
    public LoginResponse login(LoginRequest request) {
        User user = userRepository.findByEmail(request.getEmail())
                .orElse(null);
        if (user == null || !user.isActive()) {
            auditLoginFailure(request.getEmail(), "user_not_found", user != null ? user.getTenantId() : null);
            throw BusinessException.unauthorized("INVALID_CREDENTIALS", "이메일 또는 비밀번호가 올바르지 않습니다.");
        }
        if (user.getPasswordHash() == null || !passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            auditLoginFailure(request.getEmail(), "bad_password", user.getTenantId());
            throw BusinessException.unauthorized("INVALID_CREDENTIALS", "이메일 또는 비밀번호가 올바르지 않습니다.");
        }
        user.setLastLoginAt(Instant.now());
        userRepository.save(user);

        TenantContext.setTenantId(user.getTenantId());
        TenantContext.setUserId(user.getId());
        auditService.log("LOGIN_SUCCESS", "USER", user.getId(), Map.of("email", user.getEmail()));

        return buildLoginResponse(user);
    }

    @Transactional
    public LoginResponse register(RegisterRequest request) {
        Tenant tenant = resolveTenant();

        userRepository.findByEmailAndTenantId(request.getEmail(), tenant.getId()).ifPresent(existing -> {
            throw BusinessException.badRequest("EMAIL_ALREADY_EXISTS", "이미 가입된 이메일입니다.");
        });

        User user = new User();
        user.setId(UUID.randomUUID());
        user.setTenantId(tenant.getId());
        user.setEmail(request.getEmail());
        user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        user.setGlobalRole("general");
        user.setDisplayName(request.getDisplayName());
        user.setAuthProvider("local");
        user.setCreatedAt(Instant.now());
        user.setActive(true);
        userRepository.save(user);

        TenantContext.setTenantId(user.getTenantId());
        TenantContext.setUserId(user.getId());
        auditService.log("USER_REGISTER", "USER", user.getId(), Map.of("email", user.getEmail()));

        return buildLoginResponse(user);
    }

    @Transactional
    public void logout(String accessToken, LogoutRequest request) {
        denylist(accessToken);
        if (request != null) {
            denylist(request.getRefreshToken());
        }
        // 만료된 항목 정리(opportunistic prune)
        tokenDenylistRepository.deleteExpired(Instant.now());
    }

    @Transactional(readOnly = true)
    public LoginResponse refresh(RefreshRequest request) {
        Claims claims;
        try {
            claims = jwtProvider.parseClaims(request.getRefreshToken());
        } catch (Exception ex) {
            throw BusinessException.unauthorized("INVALID_REFRESH_TOKEN", "Refresh 토큰이 유효하지 않습니다.");
        }
        if (!jwtProvider.isRefreshToken(claims)) {
            throw BusinessException.unauthorized("INVALID_REFRESH_TOKEN", "Refresh 토큰이 유효하지 않습니다.");
        }
        String jti = jwtProvider.getJti(claims);
        if (jti != null && tokenDenylistRepository.existsByJti(jti)) {
            throw BusinessException.unauthorized("INVALID_REFRESH_TOKEN", "로그아웃된 토큰입니다.");
        }
        UUID userId = UUID.fromString(claims.getSubject());
        User user = userRepository.findById(userId)
                .orElseThrow(() -> BusinessException.unauthorized("INVALID_REFRESH_TOKEN", "Refresh 토큰이 유효하지 않습니다."));

        TenantContext.setTenantId(user.getTenantId());
        TenantContext.setUserId(user.getId());

        String accessToken = jwtProvider.createAccessToken(user.getId(), user.getTenantId(), user.getGlobalRole());
        return LoginResponse.builder()
                .accessToken(accessToken)
                .refreshToken(request.getRefreshToken())
                .expiresIn(900)
                .user(toUserInfo(user))
                .build();
    }

    private void denylist(String token) {
        if (token == null || token.isBlank()) {
            return;
        }
        Claims claims;
        try {
            claims = jwtProvider.parseClaims(token);
        } catch (Exception ex) {
            return; // 이미 만료/위조 토큰은 무효화 불필요
        }
        String jti = jwtProvider.getJti(claims);
        Instant expiresAt = jwtProvider.getExpiration(claims);
        if (jti == null || expiresAt == null || tokenDenylistRepository.existsByJti(jti)) {
            return;
        }
        TokenDenylist entry = new TokenDenylist();
        entry.setJti(jti);
        entry.setExpiresAt(expiresAt);
        entry.setCreatedAt(Instant.now());
        tokenDenylistRepository.save(entry);
    }

    private Tenant resolveTenant() {
        UUID headerTenantId = TenantContext.getTenantId();
        if (headerTenantId != null) {
            return tenantRepository.findById(headerTenantId)
                    .orElseThrow(() -> BusinessException.badRequest("TENANT_NOT_FOUND", "테넌트를 찾을 수 없습니다."));
        }
        return tenantRepository.findByCode(defaultTenantCode)
                .orElseThrow(() -> BusinessException.badRequest("TENANT_NOT_FOUND", "기본 테넌트를 찾을 수 없습니다."));
    }

    private LoginResponse buildLoginResponse(User user) {
        String access = jwtProvider.createAccessToken(user.getId(), user.getTenantId(), user.getGlobalRole());
        String refresh = jwtProvider.createRefreshToken(user.getId(), user.getTenantId(), user.getGlobalRole());
        return LoginResponse.builder()
                .accessToken(access)
                .refreshToken(refresh)
                .expiresIn(900)
                .user(toUserInfo(user))
                .build();
    }

    private LoginResponse.UserInfo toUserInfo(User user) {
        return LoginResponse.UserInfo.builder()
                .id(user.getId())
                .email(user.getEmail())
                .displayName(user.getDisplayName())
                .globalRole(user.getGlobalRole())
                .tenantId(user.getTenantId())
                .build();
    }

    private void auditLoginFailure(String email, String reason, UUID tenantId) {
        // P2-1: tenantId가 없으면(unknown-email) 기본 테넌트로 폴백해 로그 누락을 방지한다.
        if (tenantId == null) {
            tenantId = tenantRepository.findByCode(defaultTenantCode).map(Tenant::getId).orElse(null);
        }
        TenantContext.setTenantId(tenantId);
        auditService.log("LOGIN_FAILURE", "USER", null, Map.of("email", email, "reason", reason));
    }
}
