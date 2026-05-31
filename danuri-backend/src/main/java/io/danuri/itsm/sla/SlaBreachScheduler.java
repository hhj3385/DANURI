package io.danuri.itsm.sla;

import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * SLA 기한 경과 티켓을 주기적으로 스캔해 위반 표시한다.
 * 주기는 app.sla.breach-scan-interval-ms (기본 5분).
 */
@Component
@RequiredArgsConstructor
public class SlaBreachScheduler {

    private final SlaService slaService;

    @Scheduled(
            initialDelayString = "${app.sla.breach-scan-interval-ms:300000}",
            fixedDelayString = "${app.sla.breach-scan-interval-ms:300000}")
    public void scanForBreaches() {
        slaService.markBreaches();
    }
}
