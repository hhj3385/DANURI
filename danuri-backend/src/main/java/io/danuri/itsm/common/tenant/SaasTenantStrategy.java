package io.danuri.itsm.common.tenant;

import jakarta.persistence.EntityManager;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import java.util.UUID;

/**
 * SaaS(멀티 테넌트) 전략. PostgreSQL RLS가 행을 필터링하도록 트랜잭션 로컬
 * 세션 변수 {@code app.current_tenant}를 설정한다 (V10 정책과 연동).
 *
 * <p>RLS가 실제로 강제되려면 애플리케이션 DB 사용자가 테이블 소유자가 아니어야 한다
 * (소유자는 RLS 우회). 배포 시 전용 non-owner 역할로 접속할 것.
 */
@Component
@Profile("saas")
public class SaasTenantStrategy implements MultiTenancyStrategy {

    @Override
    public boolean isMultiTenant() {
        return true;
    }

    @Override
    public void applyTenantContext(EntityManager entityManager, UUID tenantId) {
        if (tenantId == null) {
            return;
        }
        // set_config(..., is_local=true) → 현재 트랜잭션에만 적용. 바인드 파라미터 허용.
        entityManager.createNativeQuery("SELECT set_config('app.current_tenant', :tid, true)")
                .setParameter("tid", tenantId.toString())
                .getSingleResult();
    }
}
