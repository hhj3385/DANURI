package io.danuri.itsm.user.dto;

import java.util.List;

public record BulkImportReport(int created, int skipped, List<String> errors) {
}
