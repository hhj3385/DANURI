package io.danuri.itsm.sr.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.danuri.itsm.sr.SrTicket;
import io.danuri.itsm.sr.SrStatusLog;
import io.danuri.itsm.sr.TicketComment;
import lombok.Builder;
import lombok.Data;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Data
@Builder
public class SrResponse {

    private UUID id;
    private String ticketNo;
    private String title;
    private String description;
    private String category;
    private String subCategory;
    private String priority;
    private String status;
    private UUID projectId;
    private String projectName;
    private UUID requestorId;
    private String requestorName;
    private UUID handlerId;
    private String handlerName;
    private String source;
    private Instant createdAt;
    private Instant closedAt;
    private Instant dueAt;
    private boolean slaBreached;
    private Integer aiLayerUsed;
    private Double aiConfidence;
    /** Layer 1 분류가 추천한 담당자 (자동 배정 아님 — 관리자 확정용). */
    private UUID suggestedHandlerId;
    private List<StatusLogItem> statusHistory;
    private List<CommentItem> comments;

    public static SrResponse from(SrTicket ticket) {
        return SrResponse.builder()
                .id(ticket.getId())
                .ticketNo(ticket.getTicketNo())
                .title(ticket.getTitle())
                .description(ticket.getDescription())
                .category(ticket.getCategory())
                .subCategory(ticket.getSubCategory())
                .priority(ticket.getPriority())
                .status(ticket.getStatus())
                .projectId(ticket.getProjectId())
                .requestorId(ticket.getRequestorId())
                .handlerId(ticket.getHandlerId())
                .source(ticket.getSource())
                .createdAt(ticket.getCreatedAt())
                .closedAt(ticket.getClosedAt())
                .dueAt(ticket.getDueAt())
                .slaBreached(ticket.isSlaBreached())
                .build();
    }

    @Data
    @Builder
    public static class StatusLogItem {
        private UUID id;
        private UUID ticketId;
        private String fromStatus;
        private String toStatus;
        @JsonProperty("changedById")
        private UUID changedBy;
        private String changedByName;
        private String reason;
        @JsonProperty("isLoopback")
        private boolean loopback;
        private Instant createdAt;

        public static StatusLogItem from(SrStatusLog log) {
            return StatusLogItem.builder()
                    .id(log.getId())
                    .ticketId(log.getTicketId())
                    .fromStatus(log.getFromStatus())
                    .toStatus(log.getToStatus())
                    .changedBy(log.getChangedBy())
                    .reason(log.getReason())
                    .loopback(log.isLoopback())
                    .createdAt(log.getCreatedAt())
                    .build();
        }

        public static StatusLogItem fromEnriched(SrStatusLog log, String changedByName) {
            return StatusLogItem.builder()
                    .id(log.getId())
                    .ticketId(log.getTicketId())
                    .fromStatus(log.getFromStatus())
                    .toStatus(log.getToStatus())
                    .changedBy(log.getChangedBy())
                    .changedByName(changedByName)
                    .reason(log.getReason())
                    .loopback(log.isLoopback())
                    .createdAt(log.getCreatedAt())
                    .build();
        }
    }

    @Data
    @Builder
    public static class CommentItem {
        private UUID id;
        private UUID ticketId;
        private UUID authorId;
        private String authorName;
        private String content;
        private Instant createdAt;

        public static CommentItem from(TicketComment comment) {
            return CommentItem.builder()
                    .id(comment.getId())
                    .ticketId(comment.getTicketId())
                    .authorId(comment.getAuthorId())
                    .content(comment.getContent())
                    .createdAt(comment.getCreatedAt())
                    .build();
        }

        public static CommentItem fromEnriched(TicketComment comment, String authorName) {
            return CommentItem.builder()
                    .id(comment.getId())
                    .ticketId(comment.getTicketId())
                    .authorId(comment.getAuthorId())
                    .authorName(authorName)
                    .content(comment.getContent())
                    .createdAt(comment.getCreatedAt())
                    .build();
        }
    }
}
