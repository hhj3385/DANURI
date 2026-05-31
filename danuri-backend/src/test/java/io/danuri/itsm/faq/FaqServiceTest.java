package io.danuri.itsm.faq;

import io.danuri.itsm.audit.AuditService;
import io.danuri.itsm.common.TenantContext;
import io.danuri.itsm.common.exception.BusinessException;
import io.danuri.itsm.faq.dto.FaqRequest;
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
class FaqServiceTest {

    @Mock private FaqRepository faqRepository;
    @Mock private AuditService auditService;
    @InjectMocks private FaqService faqService;

    private final UUID tenantId = UUID.randomUUID();

    @BeforeEach
    void setUp() {
        TenantContext.setTenantId(tenantId);
        TenantContext.setUserId(UUID.randomUUID());
    }

    @AfterEach
    void tearDown() {
        TenantContext.clear();
    }

    private FaqRequest request(String q, String a) {
        FaqRequest r = new FaqRequest();
        r.setQuestion(q);
        r.setAnswer(a);
        r.setCategory("일반");
        return r;
    }

    @Test
    void create_defaultsPublishedTrue() {
        when(faqRepository.save(any(Faq.class))).thenAnswer(inv -> inv.getArgument(0));

        var response = faqService.create(request("질문?", "답변."));

        assertThat(response.question()).isEqualTo("질문?");
        assertThat(response.published()).isTrue();
        assertThat(response.viewCount()).isZero();
        verify(auditService).log(any(), any(), any(), any());
    }

    @Test
    void getAndCountView_incrementsViewCount() {
        UUID id = UUID.randomUUID();
        Faq faq = new Faq();
        faq.setId(id);
        faq.setTenantId(tenantId);
        faq.setQuestion("q");
        faq.setAnswer("a");
        faq.setPublished(true);
        faq.setViewCount(5);
        faq.setCreatedAt(Instant.now());
        faq.setUpdatedAt(Instant.now());
        when(faqRepository.findByIdAndTenantId(id, tenantId)).thenReturn(Optional.of(faq));
        when(faqRepository.save(any(Faq.class))).thenAnswer(inv -> inv.getArgument(0));

        var response = faqService.getAndCountView(id);

        assertThat(response.viewCount()).isEqualTo(6);
    }

    @Test
    void getMissingFaq_throwsNotFound() {
        UUID id = UUID.randomUUID();
        when(faqRepository.findByIdAndTenantId(id, tenantId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> faqService.getAndCountView(id))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("FAQ");
    }
}
