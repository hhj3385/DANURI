package io.danuri.itsm.sr;

import io.danuri.itsm.audit.AuditLog;
import io.danuri.itsm.audit.AuditLogRepository;
import io.danuri.itsm.common.TenantContext;
import io.danuri.itsm.sr.dto.SrCreateRequest;
import io.danuri.itsm.test.support.IntegrationTestSupport;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
class SrImmutabilityTest extends IntegrationTestSupport {

    @Autowired
    private SrTicketService srTicketService;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private AuditLogRepository auditLogRepository;

    private UUID ticketId;

    private static final UUID TENANT_ID = UUID.fromString("11111111-1111-1111-1111-111111111111");
    private static final UUID ADMIN_ID = UUID.fromString("22222222-2222-2222-2222-222222222222");

    @BeforeEach
    void createTicket() {
        TenantContext.setTenantId(TENANT_ID);
        TenantContext.setUserId(ADMIN_ID);
        var request = new SrCreateRequest();
        request.setTitle("불변성 테스트");
        request.setDescription("원본 설명");
        request.setCategory("서비스 요청");
        request.setProjectId(PROJECT_ID);
        ticketId = srTicketService.create(request, "portal").getId();
    }

    @AfterEach
    void clearContext() {
        TenantContext.clear();
    }

    @Test
    void updateTitle_triggerBlocksMutation() {
        assertUpdateBlocked("title", "변경됨");
    }

    @Test
    void updateDescription_triggerBlocksMutation() {
        assertUpdateBlocked("description", "변경된 설명");
    }

    @Test
    void updateCategory_triggerBlocksMutation() {
        assertUpdateBlocked("category", "장애");
    }

    @Test
    void updateStatus_allowed() {
        jdbcTemplate.update("UPDATE sr_ticket SET status = ? WHERE id = ?",
                SrStatus.ASSIGNED, ticketId);
        String status = jdbcTemplate.queryForObject(
                "SELECT status FROM sr_ticket WHERE id = ?", String.class, ticketId);
        assertThat(status).isEqualTo(SrStatus.ASSIGNED);
    }

    @Test
    void auditLog_cannotBeUpdated() {
        UUID auditId = insertAuditRow();
        assertThatThrownBy(() ->
                jdbcTemplate.update("UPDATE audit_log SET action = ? WHERE id = ?",
                        "tampered", auditId))
                .isInstanceOf(DataAccessException.class)
                .hasMessageContaining("append-only");
    }

    @Test
    void auditLog_cannotBeDeleted() {
        UUID auditId = insertAuditRow();
        assertThatThrownBy(() ->
                jdbcTemplate.update("DELETE FROM audit_log WHERE id = ?", auditId))
                .isInstanceOf(DataAccessException.class)
                .hasMessageContaining("append-only");
    }

    private void assertUpdateBlocked(String column, String value) {
        assertThatThrownBy(() ->
                jdbcTemplate.update("UPDATE sr_ticket SET " + column + " = ? WHERE id = ?", value, ticketId))
                .isInstanceOf(DataAccessException.class)
                .satisfies(ex -> assertThat(ex.getMessage().toLowerCase())
                        .containsAnyOf("immutable", "cannot be modified"));
    }

    private UUID insertAuditRow() {
        AuditLog log = new AuditLog();
        log.setId(UUID.randomUUID());
        log.setTenantId(TENANT_ID);
        log.setActorId(ADMIN_ID);
        log.setAction("TEST_ACTION");
        log.setTargetType("sr_ticket");
        log.setTargetId(ticketId);
        log.setCreatedAt(java.time.Instant.now());
        return auditLogRepository.save(log).getId();
    }
}
