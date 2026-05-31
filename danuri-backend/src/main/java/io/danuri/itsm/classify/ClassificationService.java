package io.danuri.itsm.classify;

import io.danuri.itsm.common.TenantContext;
import io.danuri.itsm.common.exception.BusinessException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * Layer 1 키워드 기반 SR 자동 분류 (MASTER_SPEC §4.4).
 * 제목+본문에 룰 키워드가 포함되면 우선순위가 가장 높은 룰로 분류·담당자 추천.
 * 비용 0, 응답 즉시. 매칭 실패 시 미분류(향후 Layer 2 LLM 위임).
 */
@Service
@RequiredArgsConstructor
public class ClassificationService {

    private final ClassificationKeywordRepository keywordRepository;

    /** Layer 1 분류. 매칭 없으면 unmatched. */
    @Transactional(readOnly = true)
    public ClassificationResult classify(UUID tenantId, String title, String description) {
        String haystack = ((title == null ? "" : title) + " " + (description == null ? "" : description))
                .toLowerCase();
        List<ClassificationKeyword> rules = keywordRepository.findByTenantIdOrderByPriorityAsc(tenantId);
        for (ClassificationKeyword rule : rules) {
            if (haystack.contains(rule.getKeyword().toLowerCase())) {
                return ClassificationResult.layer1(rule);
            }
        }
        return ClassificationResult.unmatched();
    }

    @Transactional(readOnly = true)
    public List<ClassificationKeyword> listKeywords() {
        return keywordRepository.findByTenantIdOrderByPriorityAsc(requireTenantId());
    }

    @Transactional
    public ClassificationKeyword addKeyword(String keyword, String category, String subCategory,
                                            UUID suggestedHandlerId, Integer priority) {
        ClassificationKeyword rule = new ClassificationKeyword();
        rule.setId(UUID.randomUUID());
        rule.setTenantId(requireTenantId());
        rule.setKeyword(keyword);
        rule.setCategory(category);
        rule.setSubCategory(subCategory);
        rule.setSuggestedHandlerId(suggestedHandlerId);
        rule.setPriority(priority != null ? priority : 100);
        rule.setCreatedAt(Instant.now());
        return keywordRepository.save(rule);
    }

    @Transactional
    public void deleteKeyword(UUID id) {
        ClassificationKeyword rule = keywordRepository.findByIdAndTenantId(id, requireTenantId())
                .orElseThrow(() -> BusinessException.notFound("KEYWORD_NOT_FOUND", "키워드 룰을 찾을 수 없습니다."));
        keywordRepository.delete(rule);
    }

    private UUID requireTenantId() {
        UUID tenantId = TenantContext.getTenantId();
        if (tenantId == null) {
            throw BusinessException.unauthorized("UNAUTHORIZED", "인증이 필요합니다.");
        }
        return tenantId;
    }
}
