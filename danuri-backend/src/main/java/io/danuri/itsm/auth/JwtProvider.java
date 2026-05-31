package io.danuri.itsm.auth;

import io.danuri.itsm.config.JwtConfig;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;
import java.util.UUID;

@Component
public class JwtProvider {

    private final JwtConfig jwtConfig;
    private final SecretKey secretKey;

    public JwtProvider(JwtConfig jwtConfig) {
        this.jwtConfig = jwtConfig;
        this.secretKey = Keys.hmacShaKeyFor(jwtConfig.getSecret().getBytes(StandardCharsets.UTF_8));
    }

    public String createAccessToken(UUID userId, UUID tenantId, String globalRole) {
        return buildToken(userId, tenantId, globalRole, jwtConfig.getAccessExpiryMs(), "access");
    }

    public String createRefreshToken(UUID userId, UUID tenantId, String globalRole) {
        return buildToken(userId, tenantId, globalRole, jwtConfig.getRefreshExpiryMs(), "refresh");
    }

    /** 위젯 단기 토큰 (Decision 7). 호스트가 식별한 사용자 + 바인딩 프로젝트. */
    public String createWidgetToken(UUID userId, UUID tenantId, UUID projectId) {
        Date now = new Date();
        return Jwts.builder()
                .id(UUID.randomUUID().toString())
                .subject(userId.toString())
                .claim("tenantId", tenantId.toString())
                .claim("projectId", projectId.toString())
                .claim("globalRole", "general")
                .claim("type", "widget")
                .issuedAt(now)
                .expiration(new Date(now.getTime() + jwtConfig.getWidgetExpiryMs()))
                .signWith(secretKey)
                .compact();
    }

    private String buildToken(UUID userId, UUID tenantId, String globalRole, long expiryMs, String type) {
        Date now = new Date();
        return Jwts.builder()
                .id(UUID.randomUUID().toString())
                .subject(userId.toString())
                .claim("tenantId", tenantId.toString())
                .claim("globalRole", globalRole)
                .claim("type", type)
                .issuedAt(now)
                .expiration(new Date(now.getTime() + expiryMs))
                .signWith(secretKey)
                .compact();
    }

    /** 토큰 식별자(jti). 구버전 토큰은 null일 수 있다. */
    public String getJti(Claims claims) {
        return claims.getId();
    }

    /** 토큰 만료 시각. */
    public Instant getExpiration(Claims claims) {
        Date exp = claims.getExpiration();
        return exp != null ? exp.toInstant() : null;
    }

    public Claims parseClaims(String token) {
        return Jwts.parser()
                .verifyWith(secretKey)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    public boolean isRefreshToken(Claims claims) {
        return "refresh".equals(claims.get("type", String.class));
    }

    public boolean isWidgetToken(Claims claims) {
        return "widget".equals(claims.get("type", String.class));
    }

    public UUID getProjectId(Claims claims) {
        String pid = claims.get("projectId", String.class);
        return pid != null ? UUID.fromString(pid) : null;
    }

    public void validateToken(String token) {
        try {
            parseClaims(token);
        } catch (JwtException ex) {
            throw ex;
        }
    }
}
