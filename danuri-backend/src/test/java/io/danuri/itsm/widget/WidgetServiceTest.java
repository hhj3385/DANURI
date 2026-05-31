package io.danuri.itsm.widget;

import io.danuri.itsm.audit.AuditService;
import io.danuri.itsm.auth.JwtProvider;
import io.danuri.itsm.common.TenantContext;
import io.danuri.itsm.common.exception.BusinessException;
import io.danuri.itsm.config.JwtConfig;
import io.danuri.itsm.project.Project;
import io.danuri.itsm.project.ProjectRepository;
import io.danuri.itsm.user.User;
import io.danuri.itsm.user.UserRepository;
import io.danuri.itsm.widget.dto.WidgetSessionRequest;
import io.danuri.itsm.widget.dto.WidgetSessionResponse;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class WidgetServiceTest {

    @Mock private ProjectRepository projectRepository;
    @Mock private UserRepository userRepository;
    @Mock private JwtProvider jwtProvider;
    @Mock private JwtConfig jwtConfig;
    @Mock private AuditService auditService;

    @InjectMocks private WidgetService widgetService;

    private final UUID tenantId = UUID.randomUUID();

    @AfterEach
    void tearDown() {
        TenantContext.clear();
    }

    private Project project() {
        Project p = new Project();
        p.setId(UUID.randomUUID());
        p.setTenantId(tenantId);
        p.setCode("NIA-NSDP");
        return p;
    }

    private WidgetSessionRequest request() {
        WidgetSessionRequest r = new WidgetSessionRequest();
        r.setWidgetKey("wkey");
        r.setUserId("host-42");
        r.setDisplayName("홍길동");
        return r;
    }

    @Test
    void invalidWidgetKey_throwsUnauthorized() {
        when(projectRepository.findByWidgetKey("wkey")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> widgetService.createSession(request()))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("위젯 키");
    }

    @Test
    void newHostUser_provisionsIdentifiedUser_andIssuesShortLivedToken() {
        Project project = project();
        when(projectRepository.findByWidgetKey("wkey")).thenReturn(Optional.of(project));
        when(userRepository.findByEmailAndTenantId(any(), eq(tenantId))).thenReturn(Optional.empty());
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));
        when(jwtProvider.createWidgetToken(any(), eq(tenantId), eq(project.getId()))).thenReturn("widget.jwt");
        when(jwtConfig.getWidgetExpiryMs()).thenReturn(600_000L);

        WidgetSessionResponse response = widgetService.createSession(request());

        assertThat(response.widgetJwt()).isEqualTo("widget.jwt");
        assertThat(response.expiresIn()).isEqualTo(600);

        ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(captor.capture());
        User created = captor.getValue();
        assertThat(created.getGlobalRole()).isEqualTo("general");
        assertThat(created.getAuthProvider()).isEqualTo("widget");
        assertThat(created.getPasswordHash()).isNull();
        assertThat(created.getEmail()).isEqualTo("widget:host-42@nia-nsdp"); // 결정적 매핑
        assertThat(created.getDisplayName()).isEqualTo("홍길동");
    }

    @Test
    void existingHostUser_isReused_notRecreated() {
        Project project = project();
        User existing = new User();
        existing.setId(UUID.randomUUID());
        existing.setTenantId(tenantId);
        when(projectRepository.findByWidgetKey("wkey")).thenReturn(Optional.of(project));
        when(userRepository.findByEmailAndTenantId(any(), eq(tenantId))).thenReturn(Optional.of(existing));
        when(jwtProvider.createWidgetToken(eq(existing.getId()), eq(tenantId), eq(project.getId())))
                .thenReturn("widget.jwt");
        lenient().when(jwtConfig.getWidgetExpiryMs()).thenReturn(600_000L);

        widgetService.createSession(request());

        verify(userRepository, never()).save(any());
    }
}
