package io.danuri.itsm.user;

import io.danuri.itsm.common.tenant.CrossTenant;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface UserRepository extends JpaRepository<User, UUID> {

    Optional<User> findByEmailAndTenantId(String email, UUID tenantId);

    @CrossTenant(reason = "로그인: 테넌트 식별 전 이메일로 사용자 조회 (이후 tenantId 컨텍스트 설정)")
    Optional<User> findByEmail(String email);

    List<User> findByTenantId(UUID tenantId);
}
