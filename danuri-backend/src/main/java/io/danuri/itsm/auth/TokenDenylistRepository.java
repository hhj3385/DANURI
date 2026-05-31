package io.danuri.itsm.auth;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;

public interface TokenDenylistRepository extends JpaRepository<TokenDenylist, String> {

    boolean existsByJti(String jti);

    @Modifying
    @Query("DELETE FROM TokenDenylist t WHERE t.expiresAt < :now")
    int deleteExpired(@Param("now") Instant now);
}
