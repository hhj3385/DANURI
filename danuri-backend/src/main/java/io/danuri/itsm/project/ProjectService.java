package io.danuri.itsm.project;

import io.danuri.itsm.audit.AuditService;
import io.danuri.itsm.common.TenantContext;
import io.danuri.itsm.common.exception.BusinessException;
import io.danuri.itsm.project.dto.MemberInviteRequest;
import io.danuri.itsm.project.dto.MemberResponse;
import io.danuri.itsm.project.dto.ProjectCreateRequest;
import io.danuri.itsm.tenant.Tenant;
import io.danuri.itsm.tenant.TenantRepository;
import io.danuri.itsm.user.User;
import io.danuri.itsm.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ProjectService {

    private static final Set<String> VALID_LOCAL_ROLES =
            Set.of("project_owner", "approver", "handler", "requestor", "viewer");

    /** SaaS 무료 티어 제한 (MASTER_SPEC §2.2). enterprise/유료는 무제한. */
    private static final long SAAS_FREE_PROJECT_LIMIT = 3;
    private static final long SAAS_FREE_MEMBER_LIMIT = 10;

    private final ProjectRepository projectRepository;
    private final ProjectMemberRepository projectMemberRepository;
    private final UserRepository userRepository;
    private final TenantRepository tenantRepository;
    private final AuditService auditService;

    public Project getById(UUID projectId) {
        UUID tenantId = requireTenantId();
        return projectRepository.findByIdAndTenantId(projectId, tenantId)
                .orElseThrow(() -> BusinessException.notFound("PROJECT_NOT_FOUND", "프로젝트를 찾을 수 없습니다."));
    }

    public Project validateWidgetAccess(UUID projectId, String widgetKey) {
        return projectRepository.findByIdAndWidgetKey(projectId, widgetKey)
                .orElseThrow(() -> BusinessException.unauthorized("INVALID_WIDGET_KEY", "위젯 키가 올바르지 않습니다."));
    }

    public List<Project> listForTenant() {
        return projectRepository.findByTenantId(requireTenantId());
    }

    @Transactional
    public Project create(ProjectCreateRequest request) {
        UUID tenantId = requireTenantId();
        UUID actorId = requireActor();

        if (isSaasFree(tenantId)
                && projectRepository.countByTenantId(tenantId) >= SAAS_FREE_PROJECT_LIMIT) {
            throw BusinessException.forbidden("PROJECT_LIMIT_EXCEEDED",
                    "무료 티어 프로젝트 한도(" + SAAS_FREE_PROJECT_LIMIT + "개)를 초과했습니다. Enterprise로 전환하세요.");
        }
        if (projectRepository.existsByTenantIdAndCode(tenantId, request.getCode())) {
            throw BusinessException.badRequest("PROJECT_CODE_DUPLICATE", "이미 사용 중인 프로젝트 코드입니다.");
        }

        Project project = new Project();
        project.setId(UUID.randomUUID());
        project.setTenantId(tenantId);
        project.setCode(request.getCode());
        project.setName(request.getName());
        project.setWidgetKey(generateWidgetKey());
        project.setCreatedAt(Instant.now());
        projectRepository.save(project);

        // 생성자를 project_owner로 자동 등록
        addMember(project.getId(), actorId, "project_owner", actorId);

        auditService.log("PROJECT_CREATE", "PROJECT", project.getId(),
                Map.of("code", project.getCode(), "name", project.getName()));
        return project;
    }

    public List<MemberResponse> listMembers(UUID projectId) {
        getById(projectId); // 테넌트 접근 검증
        return projectMemberRepository.findByProjectId(projectId).stream()
                .map(member -> {
                    User user = userRepository.findById(member.getUserId()).orElse(null);
                    return new MemberResponse(
                            member.getUserId(),
                            user != null ? user.getEmail() : null,
                            user != null ? user.getDisplayName() : null,
                            member.getLocalRole(),
                            member.getInvitedAt());
                })
                .toList();
    }

    @Transactional
    public MemberResponse inviteMember(UUID projectId, MemberInviteRequest request) {
        UUID tenantId = requireTenantId();
        UUID actorId = requireActor();
        Project project = getById(projectId);

        if (!VALID_LOCAL_ROLES.contains(request.getLocalRole())) {
            throw BusinessException.badRequest("INVALID_LOCAL_ROLE", "유효하지 않은 프로젝트 역할입니다.");
        }

        User user = userRepository.findByEmailAndTenantId(request.getEmail(), tenantId)
                .orElseThrow(() -> BusinessException.notFound("USER_NOT_FOUND",
                        "초대할 사용자를 찾을 수 없습니다. 먼저 회원가입이 필요합니다."));

        if (projectMemberRepository.existsByProjectIdAndUserId(projectId, user.getId())) {
            throw BusinessException.badRequest("MEMBER_ALREADY_EXISTS", "이미 프로젝트 멤버입니다.");
        }
        if (isSaasFree(tenantId)
                && projectMemberRepository.countByProjectId(projectId) >= SAAS_FREE_MEMBER_LIMIT) {
            throw BusinessException.forbidden("MEMBER_LIMIT_EXCEEDED",
                    "무료 티어 멤버 한도(" + SAAS_FREE_MEMBER_LIMIT + "명)를 초과했습니다. Enterprise로 전환하세요.");
        }

        ProjectMember member = addMember(project.getId(), user.getId(), request.getLocalRole(), actorId);
        auditService.log("PROJECT_MEMBER_INVITE", "PROJECT", project.getId(),
                Map.of("userId", user.getId().toString(), "localRole", request.getLocalRole()));

        return new MemberResponse(user.getId(), user.getEmail(), user.getDisplayName(),
                member.getLocalRole(), member.getInvitedAt());
    }

    @Transactional
    public MemberResponse changeMemberRole(UUID projectId, UUID userId, String localRole) {
        Project project = getById(projectId);
        if (!VALID_LOCAL_ROLES.contains(localRole)) {
            throw BusinessException.badRequest("INVALID_LOCAL_ROLE", "유효하지 않은 프로젝트 역할입니다.");
        }
        ProjectMember member = projectMemberRepository.findByProjectIdAndUserId(projectId, userId)
                .orElseThrow(() -> BusinessException.notFound("MEMBER_NOT_FOUND", "프로젝트 멤버가 아닙니다."));
        member.setLocalRole(localRole);
        projectMemberRepository.save(member);
        auditService.log("PROJECT_MEMBER_ROLE_CHANGE", "PROJECT", project.getId(),
                Map.of("userId", userId.toString(), "localRole", localRole));

        User user = userRepository.findById(userId).orElse(null);
        return new MemberResponse(userId,
                user != null ? user.getEmail() : null,
                user != null ? user.getDisplayName() : null,
                localRole, member.getInvitedAt());
    }

    @Transactional
    public void removeMember(UUID projectId, UUID userId) {
        Project project = getById(projectId);
        if (!projectMemberRepository.existsByProjectIdAndUserId(projectId, userId)) {
            throw BusinessException.notFound("MEMBER_NOT_FOUND", "프로젝트 멤버가 아닙니다.");
        }
        projectMemberRepository.deleteByProjectIdAndUserId(projectId, userId);
        auditService.log("PROJECT_MEMBER_REMOVE", "PROJECT", project.getId(),
                Map.of("userId", userId.toString()));
    }

    @Transactional
    public String regenerateWidgetKey(UUID projectId) {
        Project project = getById(projectId);
        String newKey = generateWidgetKey();
        project.setWidgetKey(newKey);
        projectRepository.save(project);
        auditService.log("PROJECT_WIDGET_KEY_REGENERATE", "PROJECT", project.getId(), Map.of());
        return newKey;
    }

    private ProjectMember addMember(UUID projectId, UUID userId, String localRole, UUID invitedBy) {
        ProjectMember member = new ProjectMember();
        member.setId(UUID.randomUUID());
        member.setProjectId(projectId);
        member.setUserId(userId);
        member.setLocalRole(localRole);
        member.setInvitedAt(Instant.now());
        member.setInvitedBy(invitedBy);
        return projectMemberRepository.save(member);
    }

    private boolean isSaasFree(UUID tenantId) {
        return tenantRepository.findById(tenantId)
                .map(Tenant::getPlan)
                .map("saas_free"::equals)
                .orElse(false);
    }

    private String generateWidgetKey() {
        return (UUID.randomUUID().toString() + UUID.randomUUID().toString())
                .replace("-", "")
                .substring(0, 64);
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
