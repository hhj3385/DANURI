package io.danuri.itsm.sla;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

import java.time.Instant;
import java.util.UUID;

/**
 * 카테고리 × 우선순위별 SLA 목표값 (V8 sla_category_policy).
 * resolution_hours: 해결 목표 시간, response_hours: 응답(최초 대응) 목표 시간.
 */
@Entity
@Table(name = "sla_category_policy")
@Getter
@Setter
public class SlaCategoryPolicy {

    @Id
    private UUID id;

    @Column(name = "tenant_id", nullable = false)
    private UUID tenantId;

    @Column(nullable = false, length = 100)
    private String category;

    @Column(nullable = false, length = 10)
    private String priority;

    @Column(name = "resolution_hours", nullable = false)
    private int resolutionHours;

    @Column(name = "response_hours", nullable = false)
    private int responseHours;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;
}
