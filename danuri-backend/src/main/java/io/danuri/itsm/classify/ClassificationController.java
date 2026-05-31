package io.danuri.itsm.classify;

import io.danuri.itsm.classify.dto.ClassifyRequest;
import io.danuri.itsm.classify.dto.KeywordCreateRequest;
import io.danuri.itsm.common.ApiResponse;
import io.danuri.itsm.common.TenantContext;
import io.danuri.itsm.common.exception.BusinessException;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/classify")
@RequiredArgsConstructor
@Tag(name = "AI 분류", description = "Layer 1 키워드 룰 분류 · 키워드 규칙 관리")
public class ClassificationController {

    private final ClassificationService classificationService;

    @PostMapping
    @Operation(summary = "텍스트 분류", description = "제목+본문으로 Layer 1 키워드 분류 결과 반환")
    public ApiResponse<ClassificationResult> classify(@Valid @RequestBody ClassifyRequest request) {
        UUID tenantId = TenantContext.getTenantId();
        if (tenantId == null) {
            throw BusinessException.unauthorized("UNAUTHORIZED", "인증이 필요합니다.");
        }
        return ApiResponse.ok(classificationService.classify(tenantId, request.getTitle(), request.getDescription()));
    }

    @GetMapping("/keywords")
    @Operation(summary = "키워드 규칙 목록")
    public ApiResponse<List<KeywordResponse>> listKeywords() {
        return ApiResponse.ok(classificationService.listKeywords().stream()
                .map(KeywordResponse::from)
                .toList());
    }

    @PostMapping("/keywords")
    @Operation(summary = "키워드 규칙 추가")
    public ApiResponse<KeywordResponse> addKeyword(@Valid @RequestBody KeywordCreateRequest request) {
        var rule = classificationService.addKeyword(request.getKeyword(), request.getCategory(),
                request.getSubCategory(), request.getSuggestedHandlerId(), request.getPriority());
        return ApiResponse.ok(KeywordResponse.from(rule));
    }

    @DeleteMapping("/keywords/{id}")
    @Operation(summary = "키워드 규칙 삭제")
    public ApiResponse<Void> deleteKeyword(@PathVariable UUID id) {
        classificationService.deleteKeyword(id);
        return ApiResponse.ok(null);
    }

    public record KeywordResponse(UUID id, String keyword, String category, String subCategory,
                                  UUID suggestedHandlerId, int priority, Instant createdAt) {
        static KeywordResponse from(ClassificationKeyword k) {
            return new KeywordResponse(k.getId(), k.getKeyword(), k.getCategory(), k.getSubCategory(),
                    k.getSuggestedHandlerId(), k.getPriority(), k.getCreatedAt());
        }
    }
}
