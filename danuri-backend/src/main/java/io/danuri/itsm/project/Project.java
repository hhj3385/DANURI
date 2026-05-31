package io.danuri.itsm.project;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "project")
@Getter
@Setter
public class Project {

    @Id
    private UUID id;

    @Column(name = "tenant_id", nullable = false)
    private UUID tenantId;

    @Column(nullable = false, length = 50)
    private String code;

    @Column(nullable = false, length = 200)
    private String name;

    @Column(name = "widget_key", unique = true, length = 64)
    private String widgetKey;

    @Column(name = "sla_policy_id")
    private UUID slaPolicyId;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;
}
