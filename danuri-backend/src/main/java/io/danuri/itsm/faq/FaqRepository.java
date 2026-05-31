package io.danuri.itsm.faq;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.Optional;
import java.util.UUID;

public interface FaqRepository extends JpaRepository<Faq, UUID>, JpaSpecificationExecutor<Faq> {

    Optional<Faq> findByIdAndTenantId(UUID id, UUID tenantId);
}
