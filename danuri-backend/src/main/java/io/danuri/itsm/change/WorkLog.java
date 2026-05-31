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
@Table(name = "work_log")
@Getter
@Setter
public class WorkLog {

    @Id
    private UUID id;

    @Column(name = "change_id", nullable = false)
    private UUID changeId;

    @Column(name = "author_id", nullable = false)
    private UUID authorId;

    @Column(nullable = false)
    private String content;

    @Column(name = "log_type", nullable = false, length = 20)
    private String logType;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;
}
