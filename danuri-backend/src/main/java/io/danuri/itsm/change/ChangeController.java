package io.danuri.itsm.change;

import io.danuri.itsm.change.dto.CabDecisionRequest;
import io.danuri.itsm.change.dto.ChangeCreateRequest;
import io.danuri.itsm.change.dto.ChangeResponse;
import io.danuri.itsm.change.dto.RiskAssessRequest;
import io.danuri.itsm.change.dto.WorkLogRequest;
import io.danuri.itsm.common.ApiResponse;
import io.danuri.itsm.common.PageResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/changes")
@RequiredArgsConstructor
public class ChangeController {

    private final ChangeService changeService;

    @GetMapping
    public ApiResponse<PageResponse<ChangeResponse>> list(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) UUID projectId
    ) {
        var pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
        return ApiResponse.ok(PageResponse.from(changeService.list(pageable, status, projectId)));
    }

    @PostMapping
    public ApiResponse<ChangeResponse> create(@Valid @RequestBody ChangeCreateRequest request) {
        return ApiResponse.ok(changeService.create(request));
    }

    @GetMapping("/{id}")
    public ApiResponse<ChangeResponse> get(@PathVariable UUID id) {
        return ApiResponse.ok(changeService.getDetail(id));
    }

    @PatchMapping("/{id}/risk")
    public ApiResponse<ChangeResponse> assessRisk(
            @PathVariable UUID id,
            @Valid @RequestBody RiskAssessRequest request
    ) {
        return ApiResponse.ok(changeService.assessRisk(id, request));
    }

    @PostMapping("/{id}/cab-submit")
    public ApiResponse<ChangeResponse> cabSubmit(@PathVariable UUID id) {
        return ApiResponse.ok(changeService.cabSubmit(id));
    }

    @PostMapping("/{id}/approve")
    public ApiResponse<ChangeResponse> approve(
            @PathVariable UUID id,
            @RequestBody(required = false) CabDecisionRequest request
    ) {
        String reason = request != null ? request.getReason() : null;
        return ApiResponse.ok(changeService.approve(id, reason));
    }

    @PostMapping("/{id}/reject")
    public ApiResponse<ChangeResponse> reject(
            @PathVariable UUID id,
            @RequestBody CabDecisionRequest request
    ) {
        return ApiResponse.ok(changeService.reject(id, request.getReason()));
    }

    @PostMapping("/{id}/work-log")
    public ApiResponse<ChangeResponse.WorkLogItem> addWorkLog(
            @PathVariable UUID id,
            @Valid @RequestBody WorkLogRequest request
    ) {
        return ApiResponse.ok(changeService.addWorkLog(id, request));
    }

    @PostMapping("/{id}/test-result")
    public ApiResponse<ChangeResponse> addTestResult(
            @PathVariable UUID id,
            @Valid @RequestBody WorkLogRequest request
    ) {
        return ApiResponse.ok(changeService.addTestResult(id, request));
    }

    @PatchMapping("/{id}/close")
    public ApiResponse<ChangeResponse> close(@PathVariable UUID id) {
        return ApiResponse.ok(changeService.close(id));
    }
}
