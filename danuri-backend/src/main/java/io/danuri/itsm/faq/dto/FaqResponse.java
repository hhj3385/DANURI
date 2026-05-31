package io.danuri.itsm.faq.dto;

import io.danuri.itsm.faq.Faq;

import java.time.Instant;
import java.util.UUID;

public record FaqResponse(
        UUID id,
        String category,
        String question,
        String answer,
        boolean published,
        int viewCount,
        Instant createdAt,
        Instant updatedAt) {

    public static FaqResponse from(Faq f) {
        return new FaqResponse(f.getId(), f.getCategory(), f.getQuestion(), f.getAnswer(),
                f.isPublished(), f.getViewCount(), f.getCreatedAt(), f.getUpdatedAt());
    }
}
