package io.danuri.itsm.user;

import io.danuri.itsm.audit.AuditService;
import io.danuri.itsm.common.TenantContext;
import io.danuri.itsm.common.exception.BusinessException;
import io.danuri.itsm.user.dto.UserCreateRequest;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class UserServiceTest {

    @Mock private UserRepository userRepository;
    @Mock private PasswordEncoder passwordEncoder;
    @Mock private AuditService auditService;
    @InjectMocks private UserService userService;

    private final UUID tenantId = UUID.randomUUID();

    @BeforeEach
    void setUp() {
        TenantContext.setTenantId(tenantId);
        TenantContext.setUserId(UUID.randomUUID());
        lenient().when(passwordEncoder.encode(any())).thenReturn("hashed");
    }

    @AfterEach
    void tearDown() {
        TenantContext.clear();
    }

    private UserCreateRequest req(String email, String role) {
        UserCreateRequest r = new UserCreateRequest();
        r.setEmail(email);
        r.setDisplayName("홍길동");
        r.setGlobalRole(role);
        r.setPassword("password1");
        return r;
    }

    @Test
    void create_invalidRole_throws() {
        assertThatThrownBy(() -> userService.create(req("a@x.com", "wizard")))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("역할");
    }

    @Test
    void create_duplicateEmail_throws() {
        User existing = new User();
        existing.setTenantId(tenantId);
        when(userRepository.findByEmailAndTenantId("a@x.com", tenantId)).thenReturn(Optional.of(existing));

        assertThatThrownBy(() -> userService.create(req("a@x.com", "general")))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("이미 가입");
    }

    @Test
    void create_valid_savesUser() {
        when(userRepository.findByEmailAndTenantId("new@x.com", tenantId)).thenReturn(Optional.empty());
        when(userRepository.save(any(User.class))).thenAnswer(i -> i.getArgument(0));

        User created = userService.create(req("new@x.com", "internal"));

        assertThat(created.getEmail()).isEqualTo("new@x.com");
        assertThat(created.getGlobalRole()).isEqualTo("internal");
        assertThat(created.getPasswordHash()).isEqualTo("hashed");
    }

    @Test
    void bulkImport_createsNew_skipsDuplicate_reportsBadRole() {
        when(userRepository.findByEmailAndTenantId(eq("new@x.com"), eq(tenantId))).thenReturn(Optional.empty());
        when(userRepository.findByEmailAndTenantId(eq("dup@x.com"), eq(tenantId)))
                .thenReturn(Optional.of(new User()));
        when(userRepository.save(any(User.class))).thenAnswer(i -> i.getArgument(0));

        String csv = """
                email,displayName,role
                new@x.com,새사용자,general
                dup@x.com,중복,general
                bad@x.com,잘못,wizard
                """;

        var report = userService.bulkImport(csv);

        assertThat(report.created()).isEqualTo(1);
        assertThat(report.skipped()).isEqualTo(1);
        assertThat(report.errors()).hasSize(1);
    }
}
