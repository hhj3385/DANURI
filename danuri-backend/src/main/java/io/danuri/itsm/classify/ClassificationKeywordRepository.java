package io.danuri.itsm.classify;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ClassificationKeywordRepository extends JpaRepository<ClassificationKeyword, UUID> {

    List<ClassificationKeyword> findByTenantIdOrderByPriorityAsc(UUID tenantId);

    Optional<ClassificationKeyword> findByIdAndTenantId(UUID id, UUID tenantId);
}
