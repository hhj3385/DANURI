package io.danuri.itsm.change;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "cab_session")
@Getter
@Setter
public class CabSession {

    @Id
    private UUID id;

    @Column(name = "change_id", nullable = false)
    private UUID changeId;

    @Column(name = "board_type", nullable = false, length = 10)
    private String boardType;

    @Column(nullable = false, length = 20)
    private String status;

    @Column(name = "decided_at")
    private Instant decidedAt;

    @Column(name = "decided_by")
    private UUID decidedBy;

    @Column(name = "decision_reason")
    private String decisionReason;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;
}
