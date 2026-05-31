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
@Table(name = "change_status_log")
@Getter
@Setter
public class ChangeStatusLog {

    @Id
    private UUID id;

    @Column(name = "change_id", nullable = false)
    private UUID changeId;

    @Column(name = "from_status", length = 30)
    private String fromStatus;

    @Column(name = "to_status", nullable = false, length = 30)
    private String toStatus;

    @Column(name = "changed_by", nullable = false)
    private UUID changedBy;

    @Column
    private String reason;

    @Column(name = "is_loopback", nullable = false)
    private boolean loopback;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;
}
