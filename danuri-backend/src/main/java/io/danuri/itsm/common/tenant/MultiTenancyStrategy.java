package io.danuri.itsm.common.tenant;

import jakarta.persistence.EntityManager;

import java.util.UUID;

/**
 * 멀티테넌시 격리 전략 (MASTER_SPEC §3.4).
 *
 * 런타임 if 분기가 아니라 프로파일별 구현 주입으로 격리 방식을 결정한다.
 * - 온프레미스(단일 테넌트): 격리 불필요 → no-op
 * - SaaS(멀티 테넌트): PostgreSQL RLS용 세션 변수(app.current_tenant) 설정
 */
public interface MultiTenancyStrategy {

    /** 멀티테넌트 격리가 필요한 배포인지. */
    boolean isMultiTenant();

    /**
     * 현재 트랜잭션에 테넌트 컨텍스트를 적용한다.
     * SaaS: {@code set_config('app.current_tenant', ...)}로 RLS 정책이 필터링하도록 한다.
     * 온프레미스: no-op.
     */
    void applyTenantContext(EntityManager entityManager, UUID tenantId);
}
