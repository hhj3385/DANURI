package io.danuri.itsm.change;

import io.danuri.itsm.common.tenant.CrossTenant;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;

import java.util.Optional;
import java.util.UUID;

public interface ChangeRequestRepository extends JpaRepository<ChangeRequest, UUID>,
        JpaSpecificationExecutor<ChangeRequest> {

    Optional<ChangeRequest> findByIdAndTenantId(UUID id, UUID tenantId);

    @CrossTenant(reason = "전역 변경번호 시퀀스 — 테넌트 무관")
    @Query(value = "SELECT nextval('change_request_seq')", nativeQuery = true)
    Long nextChangeSequence();
}
