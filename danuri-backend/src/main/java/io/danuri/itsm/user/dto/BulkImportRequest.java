package io.danuri.itsm.user.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class BulkImportRequest {

    /** CSV 텍스트. 각 줄: email,displayName,role (헤더 줄 허용). */
    @NotBlank
    private String csv;
}
