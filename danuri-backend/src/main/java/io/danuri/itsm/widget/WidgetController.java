package io.danuri.itsm.widget;

import io.danuri.itsm.common.ApiResponse;
import io.danuri.itsm.widget.dto.WidgetSessionRequest;
import io.danuri.itsm.widget.dto.WidgetSessionResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/widget")
@RequiredArgsConstructor
@Tag(name = "위젯", description = "위젯 임베딩 세션 (Decision 7 — short-lived JWT)")
public class WidgetController {

    private final WidgetService widgetService;

    @PostMapping("/session")
    @Operation(summary = "위젯 세션 발급",
            description = "호스트 페이지(서버)가 위젯 키 + 식별 사용자로 10분 단기 JWT를 발급받는다.")
    public ApiResponse<WidgetSessionResponse> session(@Valid @RequestBody WidgetSessionRequest request) {
        return ApiResponse.ok(widgetService.createSession(request));
    }
}
