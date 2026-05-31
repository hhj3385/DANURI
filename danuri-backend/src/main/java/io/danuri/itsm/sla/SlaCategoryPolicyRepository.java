package io.danuri.itsm.sla;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface SlaCategoryPolicyRepository extends JpaRepository<SlaCategoryPolicy, UUID> {

    Optional<SlaCategoryPolicy> findByTenantIdAndCategoryAndPriority(UUID tenantId, String category, String priority);

    Optional<SlaCategoryPolicy> findByIdAndTenantId(UUID id, UUID tenantId);

    List<SlaCategoryPolicy> findByTenantIdOrderByCategoryAscPriorityAsc(UUID tenantId);
}
