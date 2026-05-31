package io.danuri.itsm.change.dto;

import io.danuri.itsm.change.CabSession;
import io.danuri.itsm.change.ChangeRequest;
import io.danuri.itsm.change.ChangeStatusLog;
import io.danuri.itsm.change.WorkLog;
import lombok.Builder;
import lombok.Data;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Data
@Builder
public class ChangeResponse {

    private UUID id;
    private String changeNo;
    private UUID projectId;
    private String title;
    private String description;
    private String changeType;
    private String impactLevel;
    private String urgencyLevel;
    private String riskRouting;
    private Instant plannedStartAt;
    private Instant plannedEndAt;
    private String rollbackPlan;
    private String status;
    private UUID requesterId;
    private Instant createdAt;
    private List<StatusLogItem> statusHistory;
    private List<WorkLogItem> workLogs;
    private List<CabSessionItem> cabSessions;

    public static ChangeResponse from(ChangeRequest cr) {
        return ChangeResponse.builder()
                .id(cr.getId())
                .changeNo(cr.getChangeNo())
                .projectId(cr.getProjectId())
                .title(cr.getTitle())
                .description(cr.getDescription())
                .changeType(cr.getChangeType())
                .impactLevel(cr.getImpactLevel())
                .urgencyLevel(cr.getUrgencyLevel())
                .riskRouting(cr.getRiskRouting())
                .plannedStartAt(cr.getPlannedStartAt())
                .plannedEndAt(cr.getPlannedEndAt())
                .rollbackPlan(cr.getRollbackPlan())
                .status(cr.getStatus())
                .requesterId(cr.getRequesterId())
                .createdAt(cr.getCreatedAt())
                .build();
    }

    @Data
    @Builder
    public static class StatusLogItem {
        private String fromStatus;
        private String toStatus;
        private UUID changedBy;
        private String reason;
        private boolean loopback;
        private Instant createdAt;

        public static StatusLogItem from(ChangeStatusLog log) {
            return StatusLogItem.builder()
                    .fromStatus(log.getFromStatus())
                    .toStatus(log.getToStatus())
                    .changedBy(log.getChangedBy())
                    .reason(log.getReason())
                    .loopback(log.isLoopback())
                    .createdAt(log.getCreatedAt())
                    .build();
        }
    }

    @Data
    @Builder
    public static class WorkLogItem {
        private UUID id;
        private UUID authorId;
        private String content;
        private String logType;
        private Instant createdAt;

        public static WorkLogItem from(WorkLog log) {
            return WorkLogItem.builder()
                    .id(log.getId())
                    .authorId(log.getAuthorId())
                    .content(log.getContent())
                    .logType(log.getLogType())
                    .createdAt(log.getCreatedAt())
                    .build();
        }
    }

    @Data
    @Builder
    public static class CabSessionItem {
        private UUID id;
        private String boardType;
        private String status;
        private Instant decidedAt;
        private UUID decidedBy;
        private String decisionReason;
        private Instant createdAt;

        public static CabSessionItem from(CabSession s) {
            return CabSessionItem.builder()
                    .id(s.getId())
                    .boardType(s.getBoardType())
                    .status(s.getStatus())
                    .decidedAt(s.getDecidedAt())
                    .decidedBy(s.getDecidedBy())
                    .decisionReason(s.getDecisionReason())
                    .createdAt(s.getCreatedAt())
                    .build();
        }
    }
}
