package io.danuri.itsm.user;

import io.danuri.itsm.common.ApiResponse;
import io.danuri.itsm.user.dto.BulkImportReport;
import io.danuri.itsm.user.dto.BulkImportRequest;
import io.danuri.itsm.user.dto.PasswordResetRequest;
import io.danuri.itsm.user.dto.RoleChangeRequest;
import io.danuri.itsm.user.dto.UserCreateRequest;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/users")
@RequiredArgsConstructor
@Tag(name = "회원 관리", description = "사용자 목록 · 등록 · 역할 · 비밀번호 · 일괄 등록")
public class UserController {

    private final UserService userService;

    @GetMapping
    @Operation(summary = "사용자 목록")
    public ApiResponse<List<UserSummary>> list() {
        return ApiResponse.ok(userService.listForTenant().stream().map(UserSummary::from).toList());
    }

    @PostMapping
    @Operation(summary = "회원 등록", description = "관리자가 사용자 직접 생성")
    public ApiResponse<UserSummary> create(@Valid @RequestBody UserCreateRequest request) {
        return ApiResponse.ok(UserSummary.from(userService.create(request)));
    }

    @PatchMapping("/{id}/role")
    @Operation(summary = "Global 역할 변경")
    public ApiResponse<UserSummary> changeRole(@PathVariable UUID id,
                                               @Valid @RequestBody RoleChangeRequest request) {
        return ApiResponse.ok(UserSummary.from(userService.changeGlobalRole(id, request.getGlobalRole())));
    }

    @PostMapping("/{id}/reset-password")
    @Operation(summary = "비밀번호 재설정", description = "관리자 초기화 (폐쇄망 대응)")
    public ApiResponse<Void> resetPassword(@PathVariable UUID id,
                                           @Valid @RequestBody PasswordResetRequest request) {
        userService.resetPassword(id, request.getNewPassword());
        return ApiResponse.ok(null);
    }

    @PostMapping("/bulk-import")
    @Operation(summary = "CSV 일괄 등록", description = "각 줄: email,displayName,role")
    public ApiResponse<BulkImportReport> bulkImport(@Valid @RequestBody BulkImportRequest request) {
        return ApiResponse.ok(userService.bulkImport(request.getCsv()));
    }

    public record UserSummary(UUID id, String email, String displayName, String globalRole) {
        static UserSummary from(User user) {
            return new UserSummary(user.getId(), user.getEmail(), user.getDisplayName(), user.getGlobalRole());
        }
    }
}
