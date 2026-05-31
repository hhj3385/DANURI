package io.danuri.itsm.sr;

import io.danuri.itsm.common.tenant.CrossTenant;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface SrTicketRepository extends JpaRepository<SrTicket, UUID>, JpaSpecificationExecutor<SrTicket> {

    Optional<SrTicket> findByIdAndTenantId(UUID id, UUID tenantId);

    Page<SrTicket> findByTenantId(UUID tenantId, Pageable pageable);

    /** 해결 SLA 위반 후보: 미위반 + 기한 경과 + 미종료 상태. (due_at이 null이면 자동 제외) */
    @CrossTenant(reason = "시스템 SLA 스케줄러 — 전 테넌트 위반 후보를 일괄 스캔")
    List<SrTicket> findBySlaBreachedFalseAndStatusNotInAndDueAtBefore(
            Collection<String> statuses, Instant now);

    /** 응답 SLA 위반 후보: 미응답 + 응답기한 경과 + 미위반 + 미종료. */
    @CrossTenant(reason = "시스템 SLA 스케줄러 — 전 테넌트 응답 위반 후보를 일괄 스캔")
    List<SrTicket> findByResponseBreachedFalseAndFirstRespondedAtIsNullAndStatusNotInAndResponseDueAtBefore(
            Collection<String> statuses, Instant now);

    long countByTenantIdAndCreatedAtBetween(UUID tenantId, Instant start, Instant end);

    long countByTenantIdAndStatusInAndCreatedAtBetween(UUID tenantId, Collection<String> statuses,
                                                       Instant start, Instant end);

    long countByTenantIdAndSlaBreachedTrueAndCreatedAtBetween(UUID tenantId, Instant start, Instant end);

    long countByTenantIdAndResponseBreachedTrueAndCreatedAtBetween(UUID tenantId, Instant start, Instant end);

    @CrossTenant(reason = "전역 티켓번호 시퀀스 — 테넌트 무관")
    @Query(value = "SELECT nextval('sr_ticket_seq')", nativeQuery = true)
    Long nextTicketSequence();
}
