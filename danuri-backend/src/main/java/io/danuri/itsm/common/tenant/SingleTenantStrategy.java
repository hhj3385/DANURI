package io.danuri.itsm.common.tenant;

import jakarta.persistence.EntityManager;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import java.util.UUID;

/**
 * 온프레미스(단일 테넌트) 전략. 격리 불필요 → no-op.
 * 기본 프로파일(onpremise) 및 그 외 모든 비-saas 환경에서 활성.
 */
@Component
@Profile("!saas")
public class SingleTenantStrategy implements MultiTenancyStrategy {

    @Override
    public boolean isMultiTenant() {
        return false;
    }

    @Override
    public void applyTenantContext(EntityManager entityManager, UUID tenantId) {
        // 단일 테넌트 — RLS/필터 불필요
    }
}
