package io.danuri.itsm.faq;

import io.danuri.itsm.audit.AuditService;
import io.danuri.itsm.common.TenantContext;
import io.danuri.itsm.common.exception.BusinessException;
import io.danuri.itsm.faq.dto.FaqRequest;
import io.danuri.itsm.faq.dto.FaqResponse;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class FaqService {

    private final FaqRepository faqRepository;
    private final AuditService auditService;

    @Transactional(readOnly = true)
    public List<FaqResponse> list(String query, String category, boolean publishedOnly) {
        UUID tenantId = requireTenantId();
        Specification<Faq> spec = (root, q, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.equal(root.get("tenantId"), tenantId));
            if (publishedOnly) {
                predicates.add(cb.isTrue(root.get("published")));
            }
            if (category != null && !category.isBlank()) {
                predicates.add(cb.equal(root.get("category"), category));
            }
            if (query != null && !query.isBlank()) {
                String like = "%" + query.toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("question")), like),
                        cb.like(cb.lower(root.get("answer")), like)));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };
        return faqRepository.findAll(spec, org.springframework.data.domain.Sort.by(
                        org.springframework.data.domain.Sort.Direction.DESC, "createdAt")).stream()
                .map(FaqResponse::from)
                .toList();
    }

    @Transactional
    public FaqResponse getAndCountView(UUID id) {
        Faq faq = getFaq(id);
        faq.setViewCount(faq.getViewCount() + 1);
        faqRepository.save(faq);
        return FaqResponse.from(faq);
    }

    @Transactional
    public FaqResponse create(FaqRequest request) {
        Instant now = Instant.now();
        Faq faq = new Faq();
        faq.setId(UUID.randomUUID());
        faq.setTenantId(requireTenantId());
        faq.setCategory(request.getCategory());
        faq.setQuestion(request.getQuestion());
        faq.setAnswer(request.getAnswer());
        faq.setPublished(request.getPublished() == null || request.getPublished());
        faq.setViewCount(0);
        faq.setCreatedBy(TenantContext.getUserId());
        faq.setCreatedAt(now);
        faq.setUpdatedAt(now);
        faqRepository.save(faq);
        auditService.log("FAQ_CREATE", "FAQ", faq.getId(), Map.of());
        return FaqResponse.from(faq);
    }

    @Transactional
    public FaqResponse update(UUID id, FaqRequest request) {
        Faq faq = getFaq(id);
        faq.setCategory(request.getCategory());
        faq.setQuestion(request.getQuestion());
        faq.setAnswer(request.getAnswer());
        if (request.getPublished() != null) {
            faq.setPublished(request.getPublished());
        }
        faq.setUpdatedAt(Instant.now());
        faqRepository.save(faq);
        auditService.log("FAQ_UPDATE", "FAQ", faq.getId(), Map.of());
        return FaqResponse.from(faq);
    }

    @Transactional
    public void delete(UUID id) {
        Faq faq = getFaq(id);
        faqRepository.delete(faq);
        auditService.log("FAQ_DELETE", "FAQ", id, Map.of());
    }

    private Faq getFaq(UUID id) {
        return faqRepository.findByIdAndTenantId(id, requireTenantId())
                .orElseThrow(() -> BusinessException.notFound("FAQ_NOT_FOUND", "FAQ를 찾을 수 없습니다."));
    }

    private UUID requireTenantId() {
        UUID tenantId = TenantContext.getTenantId();
        if (tenantId == null) {
            throw BusinessException.unauthorized("UNAUTHORIZED", "인증이 필요합니다.");
        }
        return tenantId;
    }
}
