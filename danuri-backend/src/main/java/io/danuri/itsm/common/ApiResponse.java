package io.danuri.itsm.common;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
public class ApiResponse<T> {

    private T data;
    private Meta meta;
    private ErrorBody error;

    public static <T> ApiResponse<T> ok(T data) {
        return ApiResponse.<T>builder()
                .data(data)
                .meta(Meta.now())
                .error(null)
                .build();
    }

    public static <T> ApiResponse<T> fail(String code, String message) {
        return ApiResponse.<T>builder()
                .data(null)
                .meta(Meta.now())
                .error(new ErrorBody(code, message))
                .build();
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class Meta {
        private Instant timestamp;
        private String requestId;

        public static Meta now() {
            return Meta.builder()
                    .timestamp(Instant.now())
                    .requestId(UUID.randomUUID().toString())
                    .build();
        }
    }

    @Data
    @AllArgsConstructor
    public static class ErrorBody {
        private String code;
        private String message;
    }
}
