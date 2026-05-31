package io.danuri.itsm.classify;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ClassificationServiceTest {

    @Mock private ClassificationKeywordRepository keywordRepository;
    @InjectMocks private ClassificationService classificationService;

    private final UUID tenantId = UUID.randomUUID();

    private ClassificationKeyword rule(String keyword, String category, int priority) {
        ClassificationKeyword k = new ClassificationKeyword();
        k.setId(UUID.randomUUID());
        k.setTenantId(tenantId);
        k.setKeyword(keyword);
        k.setCategory(category);
        k.setPriority(priority);
        k.setCreatedAt(Instant.now());
        return k;
    }

    @Test
    void matchesKeywordInDescription_returnsLayer1() {
        when(keywordRepository.findByTenantIdOrderByPriorityAsc(tenantId))
                .thenReturn(List.of(rule("바이러스", "보안", 10), rule("문의", "문의", 55)));

        var result = classificationService.classify(tenantId, "긴급", "서버에 바이러스 감염 의심");

        assertThat(result.matched()).isTrue();
        assertThat(result.category()).isEqualTo("보안");
        assertThat(result.layer()).isEqualTo(1);
        assertThat(result.confidence()).isNotNull();
    }

    @Test
    void picksHighestPriorityRule_whenMultipleMatch() {
        // priority 오름차순으로 조회된다고 가정 — 첫 매칭(가장 높은 우선순위)이 선택됨
        when(keywordRepository.findByTenantIdOrderByPriorityAsc(tenantId))
                .thenReturn(List.of(rule("장애", "장애", 20), rule("문의", "문의", 55)));

        var result = classificationService.classify(tenantId, "로그인 장애 문의", "장애가 발생했고 문의드립니다");

        assertThat(result.category()).isEqualTo("장애");
    }

    @Test
    void noMatch_returnsUnmatched() {
        when(keywordRepository.findByTenantIdOrderByPriorityAsc(tenantId))
                .thenReturn(List.of(rule("바이러스", "보안", 10)));

        var result = classificationService.classify(tenantId, "회의실 예약", "내일 회의실 예약 부탁");

        assertThat(result.matched()).isFalse();
        assertThat(result.layer()).isNull();
    }

    @Test
    void caseInsensitiveMatch() {
        when(keywordRepository.findByTenantIdOrderByPriorityAsc(tenantId))
                .thenReturn(List.of(rule("VPN", "장애", 20)));

        var result = classificationService.classify(tenantId, "vpn 접속 불가", "vpn이 안됩니다");

        assertThat(result.matched()).isTrue();
        assertThat(result.category()).isEqualTo("장애");
    }
}
