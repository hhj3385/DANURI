package io.danuri.itsm.auth;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

import java.time.Instant;

/**
 * 로그아웃 시 무효화된 JWT의 jti(토큰 식별자)를 보관한다.
 * Stateless JWT 환경에서 토큰을 강제 만료시키기 위한 denylist.
 * 만료 시각이 지난 행은 정리(prune) 대상.
 */
@Entity
@Table(name = "token_denylist")
@Getter
@Setter
public class TokenDenylist {

    @Id
    @Column(name = "jti", length = 64)
    private String jti;

    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;
}
