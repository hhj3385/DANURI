package io.danuri.itsm.project.dto;

import java.time.Instant;
import java.util.UUID;

public record MemberResponse(
        UUID userId,
        String email,
        String displayName,
        String localRole,
        Instant invitedAt) {
}
