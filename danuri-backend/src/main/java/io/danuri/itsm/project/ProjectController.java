package io.danuri.itsm.project;

import io.danuri.itsm.common.ApiResponse;
import io.danuri.itsm.project.dto.MemberInviteRequest;
import io.danuri.itsm.project.dto.MemberResponse;
import io.danuri.itsm.project.dto.MemberRoleChangeRequest;
import io.danuri.itsm.project.dto.ProjectCreateRequest;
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
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/projects")
@RequiredArgsConstructor
@Tag(name = "프로젝트", description = "프로젝트 생성 · 멤버 관리 · 위젯 키")
public class ProjectController {

    private final ProjectService projectService;

    @GetMapping
    @Operation(summary = "프로젝트 목록")
    public ApiResponse<List<ProjectSummary>> list() {
        List<ProjectSummary> projects = projectService.listForTenant().stream()
                .map(ProjectSummary::from)
                .toList();
        return ApiResponse.ok(projects);
    }

    @PostMapping
    @Operation(summary = "프로젝트 생성", description = "위젯 키 자동 발급, 생성자를 project_owner로 등록")
    public ApiResponse<ProjectSummary> create(@Valid @RequestBody ProjectCreateRequest request) {
        return ApiResponse.ok(ProjectSummary.from(projectService.create(request)));
    }

    @GetMapping("/{id}/members")
    @Operation(summary = "프로젝트 멤버 목록")
    public ApiResponse<List<MemberResponse>> members(@PathVariable UUID id) {
        return ApiResponse.ok(projectService.listMembers(id));
    }

    @PostMapping("/{id}/members/invite")
    @Operation(summary = "멤버 초대", description = "테넌트 내 기존 사용자를 프로젝트 역할로 초대")
    public ApiResponse<MemberResponse> invite(@PathVariable UUID id,
                                              @Valid @RequestBody MemberInviteRequest request) {
        return ApiResponse.ok(projectService.inviteMember(id, request));
    }

    @PatchMapping("/{id}/members/{userId}/role")
    @Operation(summary = "멤버 역할 변경", description = "프로젝트 Local 역할 매핑 변경")
    public ApiResponse<MemberResponse> changeMemberRole(@PathVariable UUID id, @PathVariable UUID userId,
                                                        @Valid @RequestBody MemberRoleChangeRequest request) {
        return ApiResponse.ok(projectService.changeMemberRole(id, userId, request.getLocalRole()));
    }

    @DeleteMapping("/{id}/members/{userId}")
    @Operation(summary = "멤버 제거")
    public ApiResponse<Void> removeMember(@PathVariable UUID id, @PathVariable UUID userId) {
        projectService.removeMember(id, userId);
        return ApiResponse.ok(null);
    }

    @PostMapping("/{id}/widget-key/regenerate")
    @Operation(summary = "위젯 키 재발급", description = "기존 키 즉시 무효화")
    public ApiResponse<Map<String, String>> regenerateWidgetKey(@PathVariable UUID id) {
        return ApiResponse.ok(Map.of("widgetKey", projectService.regenerateWidgetKey(id)));
    }

    public record ProjectSummary(UUID id, String code, String name, String widgetKey, Instant createdAt) {
        static ProjectSummary from(Project project) {
            return new ProjectSummary(
                    project.getId(), project.getCode(), project.getName(),
                    project.getWidgetKey(), project.getCreatedAt());
        }
    }
}
