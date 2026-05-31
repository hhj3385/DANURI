package io.danuri.itsm.change;

import io.danuri.itsm.audit.AuditService;
import io.danuri.itsm.change.dto.ChangeCreateRequest;
import io.danuri.itsm.change.dto.ChangeResponse;
import io.danuri.itsm.change.dto.RiskAssessRequest;
import io.danuri.itsm.change.dto.WorkLogRequest;
import io.danuri.itsm.common.TenantContext;
import io.danuri.itsm.common.exception.BusinessException;
import io.danuri.itsm.project.Project;
import io.danuri.itsm.project.ProjectMemberRepository;
import io.danuri.itsm.project.ProjectService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.Year;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ChangeService {

    private final ChangeRequestRepository changeRequestRepository;
    private final ChangeStatusLogRepository changeStatusLogRepository;
    private final WorkLogRepository workLogRepository;
    private final CabSessionRepository cabSessionRepository;
    private final ProjectMemberRepository projectMemberRepository;
    private final ProjectService projectService;
    private final AuditService auditService;

    @Transactional(readOnly = true)
    public Page<ChangeResponse> list(Pageable pageable, String status, UUID projectId) {
        UUID tenantId = requireTenantId();
        Specification<ChangeRequest> spec = (root, query, cb) -> {
            var predicates = new java.util.ArrayList<jakarta.persistence.criteria.Predicate>();
            predicates.add(cb.equal(root.get("tenantId"), tenantId));
            if (status != null && !status.isBlank()) {
                predicates.add(cb.equal(root.get("status"), status));
            }
            if (projectId != null) {
                predicates.add(cb.equal(root.get("projectId"), projectId));
            }
            return cb.and(predicates.toArray(new jakarta.persistence.criteria.Predicate[0]));
        };
        return changeRequestRepository.findAll(spec, pageable).map(ChangeResponse::from);
    }

    @Transactional
    public ChangeResponse create(ChangeCreateRequest request) {
        UUID tenantId = requireTenantId();
        UUID actorId = requireActor();
        Project project = projectService.getById(request.getProjectId());

        ChangeRequest cr = new ChangeRequest();
        cr.setId(UUID.randomUUID());
        cr.setTenantId(tenantId);
        cr.setProjectId(project.getId());
        cr.setChangeNo(generateChangeNo());
        cr.setTitle(request.getTitle());
        cr.setDescription(request.getDescription());
        cr.setChangeType(request.getChangeType());
        cr.setPlannedStartAt(request.getPlannedStartAt());
        cr.setPlannedEndAt(request.getPlannedEndAt());
        cr.setRollbackPlan(request.getRollbackPlan());
        cr.setRollbackTemplateId(request.getRollbackTemplateId());
        cr.setStatus(ChgStatus.PLAN.name().toLowerCase());
        cr.setRequesterId(actorId);
        cr.setCreatedAt(Instant.now());

        changeRequestRepository.save(cr);
        auditService.log("CHG_CREATE", "CHANGE_REQUEST", cr.getId(),
                Map.of("changeNo", cr.getChangeNo()));
        return ChangeResponse.from(cr);
    }

    @Transactional(readOnly = true)
    public ChangeResponse getDetail(UUID id) {
        ChangeRequest cr = getChange(id);
        ChangeResponse response = ChangeResponse.from(cr);
        response.setStatusHistory(changeStatusLogRepository
                .findByChangeIdOrderByCreatedAtAsc(id).stream()
                .map(ChangeResponse.StatusLogItem::from)
                .toList());
        response.setWorkLogs(workLogRepository
                .findByChangeIdOrderByCreatedAtAsc(id).stream()
                .map(ChangeResponse.WorkLogItem::from)
                .toList());
        response.setCabSessions(cabSessionRepository
                .findByChangeIdOrderByCreatedAtDesc(id).stream()
                .map(ChangeResponse.CabSessionItem::from)
                .toList());
        return response;
    }

    @Transactional
    public ChangeResponse assessRisk(UUID id, RiskAssessRequest request) {
        ChangeRequest cr = getChange(id);
        ChgStatus current = ChgStatus.from(cr.getStatus());
        ChgStatus next = ChgStatus.RISK_ASSESS;
        current.validateTransition(next);

        String routing = RiskMatrix.compute(request.getImpactLevel(), request.getUrgencyLevel());

        String from = cr.getStatus();
        cr.setImpactLevel(request.getImpactLevel());
        cr.setUrgencyLevel(request.getUrgencyLevel());
        cr.setRiskRouting(routing);
        cr.setStatus(next.name().toLowerCase());
        changeRequestRepository.save(cr);

        recordStatusLog(cr.getId(), from, cr.getStatus(), false, null);
        auditService.log("CHG_RISK_ASSESS", "CHANGE_REQUEST", cr.getId(),
                Map.of("impactLevel", request.getImpactLevel(),
                        "urgencyLevel", request.getUrgencyLevel(),
                        "routing", routing));
        return ChangeResponse.from(cr);
    }

    @Transactional
    public ChangeResponse cabSubmit(UUID id) {
        ChangeRequest cr = getChange(id);
        ChgStatus current = ChgStatus.from(cr.getStatus());

        if (cr.getRiskRouting() == null) {
            throw BusinessException.badRequest("RISK_NOT_ASSESSED", "위험도 평가가 완료되지 않았습니다.");
        }

        ChgStatus next = "ECAB".equals(cr.getRiskRouting()) ? ChgStatus.ECAB_PENDING : ChgStatus.CAB_PENDING;
        current.validateTransition(next);

        String from = cr.getStatus();
        cr.setStatus(next.name().toLowerCase());
        changeRequestRepository.save(cr);

        CabSession session = new CabSession();
        session.setId(UUID.randomUUID());
        session.setChangeId(cr.getId());
        session.setBoardType(cr.getRiskRouting());
        session.setStatus("pending");
        session.setCreatedAt(Instant.now());
        cabSessionRepository.save(session);

        recordStatusLog(cr.getId(), from, cr.getStatus(), false, null);
        auditService.log("CHG_CAB_SUBMIT", "CHANGE_REQUEST", cr.getId(),
                Map.of("boardType", cr.getRiskRouting()));
        return ChangeResponse.from(cr);
    }

    @Transactional
    public ChangeResponse approve(UUID id, String reason) {
        ChangeRequest cr = getChange(id);
        requireApproverRole(cr.getProjectId());

        ChgStatus current = ChgStatus.from(cr.getStatus());
        ChgStatus next = ChgStatus.APPROVED;
        current.validateTransition(next);

        String from = cr.getStatus();
        cr.setStatus(next.name().toLowerCase());
        changeRequestRepository.save(cr);

        updateCabSession(cr.getId(), "approved", reason);
        recordStatusLog(cr.getId(), from, cr.getStatus(), false, reason);
        auditService.log("CHG_APPROVE", "CHANGE_REQUEST", cr.getId(), Map.of());
        return ChangeResponse.from(cr);
    }

    @Transactional
    public ChangeResponse reject(UUID id, String reason) {
        if (reason == null || reason.isBlank()) {
            throw BusinessException.badRequest("REASON_REQUIRED", "거절 사유는 필수입니다.");
        }
        ChangeRequest cr = getChange(id);
        requireApproverRole(cr.getProjectId());

        ChgStatus current = ChgStatus.from(cr.getStatus());
        ChgStatus next = ChgStatus.REPLAN;
        current.validateTransition(next);

        String from = cr.getStatus();
        cr.setStatus(next.name().toLowerCase());
        changeRequestRepository.save(cr);

        updateCabSession(cr.getId(), "rejected", reason);
        recordStatusLog(cr.getId(), from, cr.getStatus(), true, reason);
        auditService.log("CHG_REJECT", "CHANGE_REQUEST", cr.getId(),
                Map.of("reason", reason));
        return ChangeResponse.from(cr);
    }

    @Transactional
    public ChangeResponse.WorkLogItem addWorkLog(UUID id, WorkLogRequest request) {
        ChangeRequest cr = getChange(id);
        ChgStatus current = ChgStatus.from(cr.getStatus());

        // APPROVED 상태에서 작업 로그 추가 시 IN_WORK로 자동 전환
        if (current == ChgStatus.APPROVED) {
            String from = cr.getStatus();
            cr.setStatus(ChgStatus.IN_WORK.name().toLowerCase());
            changeRequestRepository.save(cr);
            recordStatusLog(cr.getId(), from, cr.getStatus(), false, null);
        } else if (current != ChgStatus.IN_WORK && current != ChgStatus.REWORK) {
            throw BusinessException.badRequest("INVALID_STATUS_FOR_WORK_LOG",
                    "작업 로그는 APPROVED, IN_WORK, REWORK 상태에서만 추가할 수 있습니다.");
        }

        WorkLog log = new WorkLog();
        log.setId(UUID.randomUUID());
        log.setChangeId(cr.getId());
        log.setAuthorId(requireActor());
        log.setContent(request.getContent());
        log.setLogType(request.getLogType() != null ? request.getLogType() : "work");
        log.setCreatedAt(Instant.now());
        workLogRepository.save(log);

        auditService.log("CHG_WORK_LOG", "CHANGE_REQUEST", cr.getId(), Map.of());
        return ChangeResponse.WorkLogItem.from(log);
    }

    @Transactional
    public ChangeResponse addTestResult(UUID id, WorkLogRequest request) {
        ChangeRequest cr = getChange(id);
        ChgStatus current = ChgStatus.from(cr.getStatus());

        // IN_WORK 상태이면 IN_TEST로 먼저 전환
        if (current == ChgStatus.IN_WORK) {
            String from = cr.getStatus();
            cr.setStatus(ChgStatus.IN_TEST.name().toLowerCase());
            changeRequestRepository.save(cr);
            recordStatusLog(cr.getId(), from, cr.getStatus(), false, null);
            current = ChgStatus.IN_TEST;
        }

        if (current != ChgStatus.IN_TEST) {
            throw BusinessException.badRequest("INVALID_STATUS_FOR_TEST",
                    "테스트 결과는 IN_WORK 또는 IN_TEST 상태에서만 기록할 수 있습니다.");
        }

        WorkLog log = new WorkLog();
        log.setId(UUID.randomUUID());
        log.setChangeId(cr.getId());
        log.setAuthorId(requireActor());
        log.setContent(request.getContent());
        log.setLogType("test");
        log.setCreatedAt(Instant.now());
        workLogRepository.save(log);

        boolean success = Boolean.TRUE.equals(request.getSuccess());
        if (success) {
            String from = cr.getStatus();
            cr.setStatus(ChgStatus.DEPLOYING.name().toLowerCase());
            changeRequestRepository.save(cr);
            recordStatusLog(cr.getId(), from, cr.getStatus(), false, null);
        } else {
            String reason = request.getReason();
            if (reason == null || reason.isBlank()) {
                throw BusinessException.badRequest("REASON_REQUIRED", "테스트 실패 시 사유는 필수입니다.");
            }
            String from = cr.getStatus();
            cr.setStatus(ChgStatus.REWORK.name().toLowerCase());
            changeRequestRepository.save(cr);
            recordStatusLog(cr.getId(), from, cr.getStatus(), true, reason);
        }

        auditService.log("CHG_TEST_RESULT", "CHANGE_REQUEST", cr.getId(),
                Map.of("success", success));
        return ChangeResponse.from(cr);
    }

    @Transactional
    public ChangeResponse close(UUID id) {
        ChangeRequest cr = getChange(id);
        ChgStatus current = ChgStatus.from(cr.getStatus());
        ChgStatus next = ChgStatus.CLOSED;
        current.validateTransition(next);

        String from = cr.getStatus();
        cr.setStatus(next.name().toLowerCase());
        changeRequestRepository.save(cr);

        recordStatusLog(cr.getId(), from, cr.getStatus(), false, null);
        auditService.log("CHG_CLOSE", "CHANGE_REQUEST", cr.getId(), Map.of());
        return ChangeResponse.from(cr);
    }

    private ChangeRequest getChange(UUID id) {
        return changeRequestRepository.findByIdAndTenantId(id, requireTenantId())
                .orElseThrow(() -> BusinessException.notFound("CHG_NOT_FOUND", "변경 요청을 찾을 수 없습니다."));
    }

    private void recordStatusLog(UUID changeId, String from, String to, boolean loopback, String reason) {
        ChangeStatusLog log = new ChangeStatusLog();
        log.setId(UUID.randomUUID());
        log.setChangeId(changeId);
        log.setFromStatus(from);
        log.setToStatus(to);
        log.setChangedBy(requireActor());
        log.setReason(reason);
        log.setLoopback(loopback);
        log.setCreatedAt(Instant.now());
        changeStatusLogRepository.save(log);
    }

    private void updateCabSession(UUID changeId, String decision, String reason) {
        cabSessionRepository.findTopByChangeIdOrderByCreatedAtDesc(changeId).ifPresent(session -> {
            session.setStatus(decision);
            session.setDecidedAt(Instant.now());
            session.setDecidedBy(TenantContext.getUserId());
            session.setDecisionReason(reason);
            cabSessionRepository.save(session);
        });
    }

    private void requireApproverRole(UUID projectId) {
        UUID actorId = requireActor();
        projectMemberRepository.findByProjectIdAndUserId(projectId, actorId).ifPresentOrElse(
                member -> {
                    if (!"approver".equals(member.getLocalRole()) && !"project_owner".equals(member.getLocalRole())) {
                        throw BusinessException.forbidden("FORBIDDEN", "승인 권한이 없습니다.");
                    }
                },
                () -> { throw BusinessException.forbidden("FORBIDDEN", "프로젝트 멤버가 아닙니다."); }
        );
    }

    private String generateChangeNo() {
        Long seq = changeRequestRepository.nextChangeSequence();
        return String.format("CHG-%d-%05d", Year.now().getValue(), seq);
    }

    private UUID requireTenantId() {
        UUID tenantId = TenantContext.getTenantId();
        if (tenantId == null) {
            throw BusinessException.unauthorized("UNAUTHORIZED", "인증이 필요합니다.");
        }
        return tenantId;
    }

    private UUID requireActor() {
        UUID userId = TenantContext.getUserId();
        if (userId == null) {
            throw BusinessException.unauthorized("UNAUTHORIZED", "인증이 필요합니다.");
        }
        return userId;
    }
}
