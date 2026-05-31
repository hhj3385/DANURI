package io.danuri.itsm.sla;

import io.danuri.itsm.common.ApiResponse;
import io.danuri.itsm.common.TenantContext;
import io.danuri.itsm.common.exception.BusinessException;
import io.danuri.itsm.sla.dto.MonthlyReport;
import io.danuri.itsm.sla.dto.SlaPolicyRequest;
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
@RequestMapping("/api/v1/sla")
@RequiredArgsConstructor
@Tag(name = "SLA", description = "SLA 정책 관리 · 월별 보고서")
public class SlaController {

    private final SlaCategoryPolicyRepository policyRepository;
    private final SlaService slaService;

    @GetMapping("/policies")
    @Operation(summary = "SLA 정책 목록")
    public ApiResponse<List<PolicyResponse>> policies() {
        UUID tenantId = requireTenant();
        return ApiResponse.ok(policyRepository.findByTenantIdOrderByCategoryAscPriorityAsc(tenantId).stream()
                .map(PolicyResponse::from).toList());
    }

    @PostMapping("/policies")
    @Operation(summary = "SLA 정책 추가")
    public ApiResponse<PolicyResponse> create(@Valid @RequestBody SlaPolicyRequest request) {
        return ApiResponse.ok(PolicyResponse.from(slaService.createPolicy(request)));
    }

    @PatchMapping("/policies/{id}")
    @Operation(summary = "SLA 정책 수정")
    public ApiResponse<PolicyResponse> update(@PathVariable UUID id, @Valid @RequestBody SlaPolicyRequest request) {
        return ApiResponse.ok(PolicyResponse.from(slaService.updatePolicy(id, request)));
    }

    @DeleteMapping("/policies/{id}")
    @Operation(summary = "SLA 정책 삭제")
    public ApiResponse<Void> delete(@PathVariable UUID id) {
        slaService.deletePolicy(id);
        return ApiResponse.ok(null);
    }

    @GetMapping("/report")
    @Operation(summary = "월별 SLA 보고서", description = "year, month 기준 접수·해결·위반 집계")
    public ApiResponse<MonthlyReport> report(@RequestParam int year, @RequestParam int month) {
        return ApiResponse.ok(slaService.monthlyReport(year, month));
    }

    private UUID requireTenant() {
        UUID tenantId = TenantContext.getTenantId();
        if (tenantId == null) {
            throw BusinessException.unauthorized("UNAUTHORIZED", "인증이 필요합니다.");
        }
        return tenantId;
    }

    public record PolicyResponse(UUID id, String category, String priority,
                                 int resolutionHours, int responseHours) {
        static PolicyResponse from(SlaCategoryPolicy p) {
            return new PolicyResponse(p.getId(), p.getCategory(), p.getPriority(),
                    p.getResolutionHours(), p.getResponseHours());
        }
    }
}
