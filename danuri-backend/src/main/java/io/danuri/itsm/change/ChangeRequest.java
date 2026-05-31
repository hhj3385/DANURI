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
@Table(name = "change_request")
@Getter
@Setter
public class ChangeRequest {

    @Id
    private UUID id;

    @Column(name = "tenant_id", nullable = false)
    private UUID tenantId;

    @Column(name = "project_id", nullable = false)
    private UUID projectId;

    @Column(name = "change_no", nullable = false, unique = true, length = 30)
    private String changeNo;

    @Column(nullable = false)
    private String title;

    @Column(nullable = false)
    private String description;

    @Column(name = "change_type", nullable = false, length = 100)
    private String changeType;

    @Column(name = "impact_level", length = 10)
    private String impactLevel;

    @Column(name = "urgency_level", length = 10)
    private String urgencyLevel;

    @Column(name = "risk_routing", length = 10)
    private String riskRouting;

    @Column(name = "risk_override_by")
    private UUID riskOverrideBy;

    @Column(name = "risk_override_reason")
    private String riskOverrideReason;

    @Column(name = "planned_start_at")
    private Instant plannedStartAt;

    @Column(name = "planned_end_at")
    private Instant plannedEndAt;

    @Column(name = "rollback_plan")
    private String rollbackPlan;

    @Column(name = "rollback_template_id")
    private UUID rollbackTemplateId;

    @Column(nullable = false, length = 30)
    private String status;

    @Column(name = "requester_id", nullable = false)
    private UUID requesterId;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;
}
