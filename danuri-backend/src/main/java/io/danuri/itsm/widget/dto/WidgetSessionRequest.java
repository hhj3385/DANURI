package io.danuri.itsm.widget.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

/**
 * 호스트 페이지(서버)가 위젯 세션을 발급받기 위한 요청 (Decision 7).
 * userId/displayName은 호스트 시스템의 식별 정보.
 */
@Data
public class WidgetSessionRequest {

    @NotBlank
    private String widgetKey;

    @NotBlank
    private String userId;       // 호스트 시스템 사용자 식별자

    private String displayName;
}
