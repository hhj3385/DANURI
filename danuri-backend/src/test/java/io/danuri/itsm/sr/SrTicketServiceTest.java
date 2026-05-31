package io.danuri.itsm.sr;

import io.danuri.itsm.audit.AuditService;
import io.danuri.itsm.common.TenantContext;
import io.danuri.itsm.common.exception.BusinessException;
import io.danuri.itsm.project.Project;
import io.danuri.itsm.project.ProjectService;
import io.danuri.itsm.sr.dto.SrCreateRequest;
import io.danuri.itsm.sr.dto.SrStatusChangeRequest;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class SrTicketServiceTest {

    @Mock
    private SrTicketRepository srTicketRepository;
    @Mock
    private SrStatusLogRepository srStatusLogRepository;
    @Mock
    private TicketCommentRepository ticketCommentRepository;
    @Mock
    private ProjectService projectService;
    @Mock
    private io.danuri.itsm.project.ProjectRepository projectRepository;
    @Mock
    private io.danuri.itsm.user.UserRepository userRepository;
    @Mock
    private io.danuri.itsm.sla.SlaService slaService;
    @Mock
    private io.danuri.itsm.classify.ClassificationService classificationService;
    @Mock
    private AuditService auditService;

    @InjectMocks
    private SrTicketService srTicketService;

    private final UUID tenantId = UUID.randomUUID();
    private final UUID projectId = UUID.randomUUID();
    private final UUID userId = UUID.randomUUID();

    @BeforeEach
    void setUp() {
        TenantContext.setTenantId(tenantId);
        TenantContext.setUserId(userId);
    }

    @AfterEach
    void tearDown() {
        TenantContext.clear();
    }

    @Test
    void create_generatesTicketNo() {
        Project project = new Project();
        project.setId(projectId);
        project.setTenantId(tenantId);
        when(projectService.getById(projectId)).thenReturn(project);
        when(srTicketRepository.nextTicketSequence()).thenReturn(42L);
        when(srTicketRepository.save(any(SrTicket.class))).thenAnswer(inv -> inv.getArgument(0));

        SrCreateRequest request = new SrCreateRequest();
        request.setTitle("장애");
        request.setDescription("서버 다운");
        request.setCategory("장애");
        request.setProjectId(projectId);

        var response = srTicketService.create(request, "portal");

        assertThat(response.getTicketNo()).matches("SR-\\d{4}-00042");
        assertThat(response.getStatus()).isEqualTo(SrStatus.NEW);
        verify(auditService).log(any(), any(), any(), any());
    }

    @Test
    void changeStatus_rejectsInvalidTransition() {
        UUID ticketId = UUID.randomUUID();
        SrTicket ticket = new SrTicket();
        ticket.setId(ticketId);
        ticket.setTenantId(tenantId);
        ticket.setStatus(SrStatus.NEW);

        when(srTicketRepository.findByIdAndTenantId(ticketId, tenantId)).thenReturn(Optional.of(ticket));

        SrStatusChangeRequest request = new SrStatusChangeRequest();
        request.setToStatus(SrStatus.CLOSED);

        assertThatThrownBy(() -> srTicketService.changeStatus(ticketId, request))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("허용되지 않은");
    }

    @Test
    void assign_validHandler_setsHandlerAndTransitionsToAssigned() {
        UUID ticketId = UUID.randomUUID();
        UUID handlerId = UUID.randomUUID();
        SrTicket ticket = new SrTicket();
        ticket.setId(ticketId);
        ticket.setTenantId(tenantId);
        ticket.setStatus(SrStatus.NEW);
        when(srTicketRepository.findByIdAndTenantId(ticketId, tenantId)).thenReturn(Optional.of(ticket));

        io.danuri.itsm.user.User handler = new io.danuri.itsm.user.User();
        handler.setId(handlerId);
        handler.setTenantId(tenantId);
        handler.setActive(true);
        when(userRepository.findById(handlerId)).thenReturn(Optional.of(handler));
        when(srTicketRepository.save(any(SrTicket.class))).thenAnswer(inv -> inv.getArgument(0));

        var response = srTicketService.assign(ticketId, handlerId);

        assertThat(response.getHandlerId()).isEqualTo(handlerId);
        assertThat(response.getStatus()).isEqualTo(SrStatus.ASSIGNED);
        verify(srStatusLogRepository).save(any());
    }

    @Test
    void assign_handlerFromOtherTenant_throws() {
        UUID ticketId = UUID.randomUUID();
        UUID handlerId = UUID.randomUUID();
        SrTicket ticket = new SrTicket();
        ticket.setId(ticketId);
        ticket.setTenantId(tenantId);
        ticket.setStatus(SrStatus.NEW);
        when(srTicketRepository.findByIdAndTenantId(ticketId, tenantId)).thenReturn(Optional.of(ticket));

        io.danuri.itsm.user.User foreign = new io.danuri.itsm.user.User();
        foreign.setId(handlerId);
        foreign.setTenantId(UUID.randomUUID());
        foreign.setActive(true);
        when(userRepository.findById(handlerId)).thenReturn(Optional.of(foreign));

        assertThatThrownBy(() -> srTicketService.assign(ticketId, handlerId))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("담당자");
    }

    @Test
    void changeStatus_rejectsFromClosed() {
        UUID ticketId = UUID.randomUUID();
        SrTicket ticket = new SrTicket();
        ticket.setId(ticketId);
        ticket.setTenantId(tenantId);
        ticket.setStatus(SrStatus.CLOSED);
        ticket.setClosedAt(Instant.now());

        when(srTicketRepository.findByIdAndTenantId(ticketId, tenantId)).thenReturn(Optional.of(ticket));

        SrStatusChangeRequest request = new SrStatusChangeRequest();
        request.setToStatus(SrStatus.ASSIGNED);

        assertThatThrownBy(() -> srTicketService.changeStatus(ticketId, request))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("종결");
    }
}
