package io.danuri.itsm.sr;

import io.danuri.itsm.audit.AuditService;
import io.danuri.itsm.classify.ClassificationResult;
import io.danuri.itsm.classify.ClassificationService;
import io.danuri.itsm.common.TenantContext;
import io.danuri.itsm.common.exception.BusinessException;
import io.danuri.itsm.project.Project;
import io.danuri.itsm.project.ProjectRepository;
import io.danuri.itsm.project.ProjectService;
import io.danuri.itsm.sr.dto.SrCreateRequest;
import io.danuri.itsm.sr.dto.SrResponse;
import io.danuri.itsm.sr.dto.SrStatusChangeRequest;
import io.danuri.itsm.sla.SlaService;
import io.danuri.itsm.user.User;
import io.danuri.itsm.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.Year;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class SrTicketService {

    private static final Set<String> FORBIDDEN_SR_CATEGORIES = Set.of("변경", "change");

    private final SrTicketRepository srTicketRepository;
    private final SrStatusLogRepository srStatusLogRepository;
    private final TicketCommentRepository ticketCommentRepository;
    private final ProjectService projectService;
    private final ProjectRepository projectRepository;
    private final UserRepository userRepository;
    private final SlaService slaService;
    private final ClassificationService classificationService;
    private final AuditService auditService;

    @Transactional(readOnly = true)
    public Page<SrResponse> list(Pageable pageable, String status, String category, UUID handlerId) {
        UUID tenantId = requireTenantId();
        Specification<SrTicket> spec = (root, query, cb) -> {
            var predicates = new java.util.ArrayList<jakarta.persistence.criteria.Predicate>();
            predicates.add(cb.equal(root.get("tenantId"), tenantId));
            if (status != null && !status.isBlank()) {
                predicates.add(cb.equal(root.get("status"), status));
            }
            if (category != null && !category.isBlank()) {
                predicates.add(cb.equal(root.get("category"), category));
            }
            if (handlerId != null) {
                predicates.add(cb.equal(root.get("handlerId"), handlerId));
            }
            return cb.and(predicates.toArray(new jakarta.persistence.criteria.Predicate[0]));
        };
        return srTicketRepository.findAll(spec, pageable).map(SrResponse::from);
    }

    @Transactional
    public SrResponse create(SrCreateRequest request, String source) {
        // Decision 7: 모든 SR은 인증된(식별된) 사용자에서 발생. 익명 system user 없음.
        UUID tenantId = requireTenantId();
        UUID requestorId = requireActor();
        Project project = projectService.getById(request.getProjectId());

        // MASTER_SPEC Decision 2: SR에서 '변경' 카테고리 금지
        if (FORBIDDEN_SR_CATEGORIES.contains(request.getCategory().toLowerCase())) {
            throw BusinessException.badRequest("INVALID_SR_CATEGORY",
                "'변경'은 SR 카테고리로 사용할 수 없습니다. 변경 관리는 /api/v1/changes를 사용하세요.");
        }

        SrTicket ticket = new SrTicket();
        ticket.setId(UUID.randomUUID());
        ticket.setTenantId(tenantId);
        ticket.setProjectId(project.getId());
        ticket.setTicketNo(generateTicketNo());
        ticket.setTitle(request.getTitle());
        ticket.setDescription(request.getDescription());
        ticket.setCategory(request.getCategory());
        ticket.setSubCategory(request.getSubCategory());
        ticket.setPriority("medium");
        ticket.setStatus(SrStatus.NEW);
        ticket.setRequestorId(requestorId);
        ticket.setSource(resolveSource(source, request.getSourceType()));
        Instant now = Instant.now();
        ticket.setCreatedAt(now);
        // SLA 정책 자동 적용: 해결 기한 + 응답 기한 계산 (정책 없으면 null)
        ticket.setDueAt(slaService.computeDueAt(tenantId, ticket.getCategory(), ticket.getPriority(), now));
        ticket.setResponseDueAt(
                slaService.computeResponseDueAt(tenantId, ticket.getCategory(), ticket.getPriority(), now));

        // Layer 1 키워드 AI 분류: 매칭 시 ai 필드 기록 + sub_category 보완 (담당자는 추천만, 자동배정 X)
        ClassificationResult classification =
                classificationService.classify(tenantId, ticket.getTitle(), ticket.getDescription());
        if (classification != null && classification.matched()) {
            ticket.setAiLayerUsed((short) 1);
            ticket.setAiConfidence(classification.confidence());
            if ((ticket.getSubCategory() == null || ticket.getSubCategory().isBlank())
                    && classification.subCategory() != null) {
                ticket.setSubCategory(classification.subCategory());
            }
        }

        srTicketRepository.save(ticket);
        auditService.log("TICKET_CREATE", "SR_TICKET", ticket.getId(), Map.of(
                "ticketNo", ticket.getTicketNo(),
                "category", ticket.getCategory()
        ));
        SrResponse response = SrResponse.from(ticket);
        if (classification != null && classification.matched()) {
            response.setSuggestedHandlerId(classification.suggestedHandlerId());
        }
        return response;
    }

    @Transactional(readOnly = true)
    public SrResponse getDetail(UUID id) {
        SrTicket ticket = getTicket(id);
        List<SrStatusLog> logs = srStatusLogRepository.findByTicketIdOrderByCreatedAtAsc(id);
        List<TicketComment> comments = ticketCommentRepository.findByTicketIdOrderByCreatedAtAsc(id);

        // 사용자 ID 일괄 수집 (N+1 방지)
        Set<UUID> userIds = new HashSet<>();
        if (ticket.getRequestorId() != null) userIds.add(ticket.getRequestorId());
        if (ticket.getHandlerId() != null) userIds.add(ticket.getHandlerId());
        logs.forEach(l -> { if (l.getChangedBy() != null) userIds.add(l.getChangedBy()); });
        comments.forEach(c -> { if (c.getAuthorId() != null) userIds.add(c.getAuthorId()); });

        Map<UUID, String> userNames = userRepository.findAllById(userIds).stream()
                .collect(Collectors.toMap(User::getId, User::getDisplayName));

        String projectName = projectRepository.findById(ticket.getProjectId())
                .map(p -> p.getName()).orElse(null);

        SrResponse response = SrResponse.from(ticket);
        response.setProjectName(projectName);
        response.setRequestorName(userNames.getOrDefault(ticket.getRequestorId(), "알 수 없음"));
        response.setHandlerName(ticket.getHandlerId() != null ? userNames.get(ticket.getHandlerId()) : null);

        response.setStatusHistory(logs.stream()
                .map(l -> SrResponse.StatusLogItem.fromEnriched(l,
                        userNames.getOrDefault(l.getChangedBy(), "알 수 없음")))
                .toList());
        response.setComments(comments.stream()
                .map(c -> SrResponse.CommentItem.fromEnriched(c,
                        userNames.getOrDefault(c.getAuthorId(), "알 수 없음")))
                .toList());
        return response;
    }

    @Transactional
    public SrResponse changeStatus(UUID id, SrStatusChangeRequest request) {
        SrTicket ticket = getTicket(id);
        String from = ticket.getStatus();
        String to = request.getToStatus();

        try {
            SrStatus.validateTransition(from, to);
        } catch (IllegalStateException ex) {
            if ("closed".equals(from)) {
                throw BusinessException.badRequest("STATUS_FINAL", "종결된 티켓은 상태를 변경할 수 없습니다.");
            }
            throw BusinessException.badRequest("STATUS_TRANSITION_INVALID",
                    "허용되지 않은 상태 전환입니다: " + from + " → " + to);
        }

        ticket.setStatus(to);
        if (SrStatus.CLOSED.equals(to)) {
            ticket.setClosedAt(Instant.now());
        }
        if (SrStatus.ASSIGNED.equals(to) && ticket.getHandlerId() == null) {
            UUID actor = TenantContext.getUserId();
            if (actor != null) {
                ticket.setHandlerId(actor);
            }
        }

        srTicketRepository.save(ticket);

        SrStatusLog log = new SrStatusLog();
        log.setId(UUID.randomUUID());
        log.setTicketId(ticket.getId());
        log.setFromStatus(from);
        log.setToStatus(to);
        log.setChangedBy(requireActor());
        log.setReason(request.getReason());
        log.setLoopback(SrStatus.REASSIGN.equals(to));
        log.setCreatedAt(Instant.now());
        srStatusLogRepository.save(log);

        auditService.log("STATUS_CHANGE", "SR_TICKET", ticket.getId(), Map.of(
                "from", from,
                "to", to
        ));
        return SrResponse.from(ticket);
    }

    @Transactional
    public SrResponse assign(UUID id, UUID handlerId) {
        SrTicket ticket = getTicket(id);
        User handler = userRepository.findById(handlerId)
                .filter(u -> u.getTenantId().equals(ticket.getTenantId()) && u.isActive())
                .orElseThrow(() -> BusinessException.badRequest("INVALID_HANDLER",
                        "유효한 담당자가 아닙니다."));

        String from = ticket.getStatus();
        ticket.setHandlerId(handler.getId());
        // 신규 접수 상태면 '담당 지정'으로 전환 (재배정은 상태 유지)
        if (SrStatus.NEW.equals(from)) {
            ticket.setStatus(SrStatus.ASSIGNED);
        }
        srTicketRepository.save(ticket);

        if (!from.equals(ticket.getStatus())) {
            SrStatusLog log = new SrStatusLog();
            log.setId(UUID.randomUUID());
            log.setTicketId(ticket.getId());
            log.setFromStatus(from);
            log.setToStatus(ticket.getStatus());
            log.setChangedBy(requireActor());
            log.setReason(null);
            log.setLoopback(false);
            log.setCreatedAt(Instant.now());
            srStatusLogRepository.save(log);
        }

        auditService.log("SR_ASSIGN", "SR_TICKET", ticket.getId(),
                Map.of("handlerId", handler.getId().toString()));
        return SrResponse.from(ticket);
    }

    @Transactional
    public SrResponse.CommentItem addComment(UUID id, String content) {
        SrTicket ticket = getTicket(id);
        TicketComment comment = new TicketComment();
        comment.setId(UUID.randomUUID());
        comment.setTicketId(ticket.getId());
        comment.setAuthorId(requireActor());
        comment.setContent(content);
        comment.setCreatedAt(Instant.now());
        ticketCommentRepository.save(comment);
        auditService.log("TICKET_COMMENT", "SR_TICKET", ticket.getId(), Map.of("commentId", comment.getId()));
        return SrResponse.CommentItem.from(comment);
    }

    private SrTicket getTicket(UUID id) {
        return srTicketRepository.findByIdAndTenantId(id, requireTenantId())
                .orElseThrow(() -> BusinessException.notFound("TICKET_NOT_FOUND", "SR 티켓을 찾을 수 없습니다."));
    }

    private String generateTicketNo() {
        Long seq = srTicketRepository.nextTicketSequence();
        return String.format("SR-%d-%05d", Year.now().getValue(), seq);
    }

    private String resolveSource(String source, String sourceType) {
        if (source != null && !source.isBlank()) {
            return source;
        }
        if (sourceType != null && !sourceType.isBlank()) {
            return sourceType;
        }
        return "portal";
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
            thro