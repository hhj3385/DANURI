package io.danuri.itsm.sla.dto;

public record MonthlyReport(
        int year,
        int month,
        long created,
        long resolved,
        long resolutionBreached,
        long responseBreached,
        double resolutionAttainmentPercent) {
}
