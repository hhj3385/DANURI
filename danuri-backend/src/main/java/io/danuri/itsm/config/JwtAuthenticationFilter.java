package io.danuri.itsm.config;

import io.danuri.itsm.auth.JwtProvider;
import io.danuri.itsm.auth.TokenDenylistRepository;
import io.danuri.itsm.common.TenantContext;
import io.jsonwebtoken.Claims;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;
import java.util.UUID;

@Component
@RequiredArgsConstructor
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtProvider jwtProvider;
    private final TokenDenylistRepository tokenDenylistRepository;

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        try {
            String header = request.getHeader(HttpHeaders.AUTHORIZATION);
            if (header != null && header.startsWith("Bearer ")) {
                String token = header.substring(7);
                Claims claims = jwtProvider.parseClaims(token);
                String jti = jwtProvider.getJti(claims);
                boolean denied = jti != null && tokenDenylistRepository.existsByJti(jti);
                if (!jwtProvider.isRefreshToken(claims) && !denied) {
                    UUID userId = UUID.fromString(claims.getSubject());
                    UUID tenantId = UUID.fromString(claims.get("tenantId", String.class));
                    TenantContext.setTenantId(tenantId);
                    TenantContext.setUserId(userId);

                    String authority;
                    if (jwtProvider.isWidgetToken(claims)) {
                        // Decision 7: 위젯 토큰은 바인딩된 프로젝트로만 SR 등록 허용
                        authority = "ROLE_WIDGET";
                        UUID projectId = jwtProvider.getProjectId(claims);
                        if (projectId != null) {
                            request.setAttribute("widgetProjectId", projectId);
                        }
                    } else {
                        authority = "ROLE_" + claims.get("globalRole", String.class).toUpperCase();
                    }
                    var auth = new UsernamePasswordAuthenticationToken(
                            userId, null, List.of(new SimpleGrantedAuthority(authority)));
                    SecurityContextHolder.getContext().setAuthentication(auth);
                }
            }
            chain.doFilter(request, response);
        } finally {
            TenantContext.clear();
        }
    }
}
