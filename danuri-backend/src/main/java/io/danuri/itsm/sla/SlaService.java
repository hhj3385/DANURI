package io.danuri.itsm.sla;

import io.danuri.itsm.audit.AuditService;
import io.danuri.itsm.common.TenantContext;
import io.danuri.itsm.common.exception.BusinessException;
import io.danuri.itsm.sla.dto.MonthlyReport;
import io.danuri.itsm.sla.dto.SlaPolicyRequest;
import io.danuri.itsm.sr.SrStatus;
import io.danuri.itsm.sr.SrTicket;
import io.danuri.itsm.sr.SrTicketRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class SlaService {

    private static final Logger log = LoggerFactory.getLogger(SlaService.class);

    /** SLA 위반 집계를 멈추는 종료 상태(이미 해결/종결됨). */
    private static final Set<String> TERMINAL_STATUSES = Set.of(SrStatus.RESOLVED, SrStatus.CLOSED);

    private final SlaCategoryPolicyRepository policyRepository;
    private final SrTicketRepository srTicketRepository;
    private final AuditService auditService;

    /** 해결 기한(due_at) 계산. 매칭 정책 없으면 null. */
    @Transactional(readOnly = true)
    public Instant computeDueAt(UUID tenantId, String category, String priority, Instant createdAt) {
        return policyRepository.findByTenantIdAndCategoryAndPriority(tenantId, category, priority)
                .map(policy -> createdAt.plus(Duration.ofHours(policy.getResolutionHours())))
                .orElse(null);
    }

    /** 응답 기한(response_due_at) 계산. 매칭 정책 없으면 null. */
    @Transactional(readOnly = true)
    public Instant computeResponseDueAt(UUID tenantId, String category, String priority, Instant createdAt) {
        return policyRepository.findByTenantIdAndCategoryAndPriority(tenantId, category, priority)
                .map(policy -> createdAt.plus(Duration.ofHours(policy.getResponseHours())))
                .orElse(null);
    }

    /**
     * 기한 경과 티켓을 SLA 위반으로 표시 (해결 + 응답). 스케줄러가 주기 호출.
     * @return 새로 위반 처리된 티켓 수(해결+응답 합산)
     */
    @Transactional
    public int markBreaches() {
        Instant now = Instant.now();
        int marked = 0;

        for (SrTicket ticket : srTicketRepository
                .findBySlaBreachedFalseAndStatusNotInAndDueAtBefore(TERMINAL_STATUSES, now)) {
            ticket.setSlaBreached(true);
            srTicketRepository.save(ticket);
            audit(ticket, "SLA_BREACH", ticket.getDueAt());
            marked++;
        }
        for (SrTicket ticket : srTicketRepository
                .findByResponseBreachedFalseAndFirstRespondedAtIsNullAndStatusNotInAndResponseDueAtBefore(
                        TERMINAL_STATUSES, now)) {
            ticket.setResponseBreached(true);
            srTicketRepository.save(ticket);
            audit(ticket, "SLA_RESPONSE_BREACH", ticket.getResponseDueAt());
            marked++;
        }
        if (marked > 0) {
            log.info("SLA breach scan: {} ticket(s) marked breached", marked);
        }
        return marked;
    }

    // ── 정책 CRUD ──

    @Transactional
    public SlaCategoryPolicy createPolicy(SlaPolicyRequest request) {
        UUID tenantId = requireTenantId();
        SlaCategoryPolicy policy = new SlaCategoryPolicy();
        policy.setId(UUID.randomUUID());
        policy.setTenantId(tenantId);
        policy.setCategory(request.getCategory());
        policy.setPriority(request.getPriority());
        policy.setResolutionHours(request.getResolutionHours());
        policy.setResponseHours(request.getResponseHours());
        policy.setCreatedAt(Instant.now());
        policyRepository.save(policy);
        auditService.log("SLA_POLICY_CREATE", "SLA_POLICY", policy.getId(), Map.of());
        return policy;
    }

    @Transactional
    public SlaCategoryPolicy updatePolicy(UUID id, SlaPolicyRequest request) {
        SlaCategoryPolicy policy = policyRepository.findByIdAndTenantId(id, requireTenantId())
                .orElseThrow(() -> BusinessException.notFound("SLA_POLICY_NOT_FOUND", "SLA 정책을 찾을 수 없습니다."));
        policy.setCategory(request.getCategory());
        policy.setPriority(request.getPriority());
        policy.setResolutionHours(request.getResolutionHours());
        policy.setResponseHours(request.getResponseHours());
        policyRepository.save(policy);
        auditService.log("SLA_POLICY_UPDATE", "SLA_POLICY", policy.getId(), Map.of());
        return policy;
    }

    @Transactional
    public void deletePolicy(UUID id) {
        SlaCategoryPolicy policy = policyRepository.findByIdAndTenantId(id, requireTenantId())
                .orElseThrow(() -> BusinessException.notFound("SLA_POLICY_NOT_FOUND", "SLA 정책을 찾을 수 없습니다."));
        policyRepository.delete(policy);
        auditService.log("SLA_POLICY_DELETE", "SLA_POLICY", id, Map.of());
    }

    // ── 월별 보고서 ──

    @Transactional(readOnly = true)
    public MonthlyReport monthlyReport(int year, int month) {
        UUID tenantId = requireTenantId();
        Instant start = LocalDate.of(year, month, 1).atStartOfDay().toInstant(ZoneOffset.UTC);
        Instant end = LocalDate.of(year, month, 1).plusMonths(1).atStartOfDay().toInstant(ZoneOffset.UTC);

        long created = srTicketRepository.countByTenantIdAndCreatedAtBetween(tenantId, start, end);
        long resolved = srTicketRepository.countByTenantIdAndStatusInAndCreatedAtBetween(
                tenantId, List.of(SrStatus.RESOLVED, SrStatus.CLOSED), start, end);
        long resolutionBreached = srTicketRepository
                .countByTenantIdAndSlaBreachedTrueAndCreatedAtBetween(tenantId, start, end);
        long responseBreached = srTicketRepository
                .countByTenantIdAndResponseBreachedTrueAndCreatedAtBetween(tenantId, start, end);

        double attainment = created == 0 ? 100.0
                : Math.round((1.0 - (double) resolutionBreached / created) * 1000) / 10.0;
        return new MonthlyReport(year, month, created, resolved, resolutionBreached, responseBreached, attainment);
    }

    private void audit(SrTicket ticket, String action, Instant due) {
        try {
            TenantContext.setTenantId(ticket.getTenantId());
            TenantContext.setUserId(null);
            auditService.log(action, "SR_TICKET", ticket.getId(),
                    Map.of("ticketNo", ticket.getTicketNo(), "due", String.valueOf(due)));
        } finally {
            TenantContext.clear();
        }
    }

    private UUID requireTenantId() {
        UUID tenantId = TenantContext.getTenantId();
        if (tenantId == null) {
            throw BusinessException.unauthorized("UNAUTHORIZED", "인증이 필요합니다.");
        }
        return tenantId;
    }
}
