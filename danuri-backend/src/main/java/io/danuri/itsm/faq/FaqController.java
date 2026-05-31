package io.danuri.itsm.faq;

import io.danuri.itsm.common.ApiResponse;
import io.danuri.itsm.faq.dto.FaqRequest;
import io.danuri.itsm.faq.dto.FaqResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/faqs")
@RequiredArgsConstructor
@Tag(name = "FAQ", description = "지식베이스 · FAQ 관리 및 검색")
public class FaqController {

    private final FaqService faqService;

    @GetMapping
    @Operation(summary = "FAQ 목록·검색", description = "query(질문/답변), category 필터. publishedOnly로 노출 항목만.")
    public ApiResponse<List<FaqResponse>> list(
            @RequestParam(required = false) String query,
            @RequestParam(required = false) String category,
            @RequestParam(defaultValue = "false") boolean publishedOnly) {
        return ApiResponse.ok(faqService.list(query, category, publishedOnly));
    }

    @GetMapping("/{id}")
    @Operation(summary = "FAQ 상세", description = "조회수 증가")
    public ApiResponse<FaqResponse> get(@PathVariable UUID id) {
        return ApiResponse.ok(faqService.getAndCountView(id));
    }

    @PostMapping
    @Operation(summary = "FAQ 등록")
    public ApiResponse<FaqResponse> create(@Valid @RequestBody FaqRequest request) {
        return ApiResponse.ok(faqService.create(request));
    }

    @PatchMapping("/{id}")
    @Operation(summary = "FAQ 수정")
    public ApiResponse<FaqResponse> update(@PathVariable UUID id, @Valid @RequestBody FaqRequest request) {
        return ApiResponse.ok(faqService.update(id, request));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "FAQ 삭제")
    public ApiResponse<Void> delete(@PathVariable UUID id) {
        faqService.delete(id);
        return ApiResponse.ok(null);
    }
}
