package io.danuri.itsm.classify.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

import java.util.UUID;

@Data
public class KeywordCreateRequest {

    @NotBlank
    private String keyword;

    @NotBlank
    private String category;

    private String subCategory;

    private UUID suggestedHandlerId;

    private Integer priority;
}
