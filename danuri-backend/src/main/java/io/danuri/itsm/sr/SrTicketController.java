package io.danuri.itsm.sr;

import io.danuri.itsm.common.ApiResponse;
import io.danuri.itsm.common.PageResponse;
import io.danuri.itsm.sr.dto.SrAssignRequest;
import io.danuri.itsm.sr.dto.SrCreateRequest;
import io.danuri.itsm.sr.dto.SrResponse;
import io.danuri.itsm.sr.dto.SrStatusChangeRequest;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/sr")
@RequiredArgsConstructor
@Tag(name = "SR 관리", description = "서비스 요청 · 장애 · 문의 티켓 처리")
public class SrTicketController {

    private final SrTicketService srTicketService;

    @GetMapping
    @Operation(summary = "SR 목록 조회")
    @Parameter(name = "status", description = "상태 필터 (new|assigned|in_progress|...)")
    @Parameter(name = "category", description = "유형 필터")
    @Parameter(name = "page", description = "페이지 번호 (0부터)")
    @Parameter(name = "size", description = "페이지 크기 (기본 20)")
    public ApiResponse<PageResponse<SrResponse>> list(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) UUID handlerId
    ) {
        var pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
        var result = srTicketService.list(pageable, status, category, handlerId);
        return ApiResponse.ok(PageResponse.from(result));
    }

    @PostMapping
    @Operation(summary = "SR 생성", description = "관리자 또는 위젯 JWT 인증 필요 (Decision 7 — 익명 등록 폐기)")
    public ApiResponse<SrResponse> create(@Valid @RequestBody SrCreateRequest request,
                                          HttpServletRequest httpRequest) {
        var auth = SecurityContextHolder.getContext().getAuthentication();
        boolean widget = auth != null && auth.getAuthorities().stream()
                .anyMatch(a -> "ROLE_WIDGET".equals(a.getAuthority()));
        if (widget) {
            // 위젯 토큰에 바인딩된 프로젝트로 강제 (다른 프로젝트 등록 방지)
            Object boundProject = httpRequest.getAttribute("widgetProjectId");
            if (boundProject instanceof UUID projectId) {
                request.setProjectId(projectId);
            }
            return ApiResponse.ok(srTicketService.create(request, "widget"));
        }
        return ApiResponse.ok(srTicketService.create(request, request.getSourceType()));
    }

    @GetMapping("/{id}")
    @Operation(summary = "SR 상세 조회", description = "댓글·상태이력 포함")
    public ApiResponse<SrResponse> get(@PathVariable UUID id) {
        return ApiResponse.ok(srTicketService.getDetail(id));
    }

    @PatchMapping("/{id}/status")
    @Operation(summary = "SR 상태 전환", description = "허용된 전환만 가능. MASTER_SPEC §7.1 참조")
    public ApiResponse<SrResponse> changeStatus(
            @PathVariable UUID id,
            @Valid @RequestBody SrStatusChangeRequest request
    ) {
        return ApiResponse.ok(srTicketService.changeStatus(id, request));
    }

    @PatchMapping("/{id}/assign")
    @Operation(summary = "담당자 배정", description = "관리자가 담당자 확정. 신규 접수면 '담당 지정'으로 전환.")
    public ApiResponse<SrResponse> assign(
            @PathVariable UUID id,
            @Valid @RequestBody SrAssignRequest request
    ) {
        return ApiResponse.ok(srTicketService.assign(id, request.getHandlerId()));
    }

    @PostMapping("/{id}/comments")
    @Operation(summary = "댓글(메모) 추가", description = "Append-only. 삭제 불가.")
    public ApiResponse<SrResponse.CommentItem> addComment(
            @PathVariable UUID id,
            @Valid @RequestBody Map<String, String> body
    ) {
        String content = body.get("content");
        if (content == null || content.isBlank()) {
            throw new IllegalArgumentException("content is required");
        }
        return ApiResponse.ok(srTicketService.addComment(id, content));
    }
}
