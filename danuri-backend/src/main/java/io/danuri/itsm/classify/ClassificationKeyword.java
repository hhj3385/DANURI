package io.danuri.itsm.classify;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

import java.time.Instant;
import java.util.UUID;

/** Layer 1 키워드 분류 룰 (키워드 → 카테고리/담당자). */
@Entity
@Table(name = "classification_keyword")
@Getter
@Setter
public class ClassificationKeyword {

    @Id
    private UUID id;

    @Column(name = "tenant_id", nullable = false)
    private UUID tenantId;

    @Column(nullable = false, length = 100)
    private String keyword;

    @Column(nullable = false, length = 50)
    private String category;

    @Column(name = "sub_category", length = 100)
    private String subCategory;

    @Column(name = "suggested_handler_id")
    private UUID suggestedHandlerId;

    @Column(nullable = false)
    private int priority;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;
}
