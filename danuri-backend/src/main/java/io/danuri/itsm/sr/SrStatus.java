package io.danuri.itsm.sr;

import java.util.List;
import java.util.Map;
import java.util.Set;

public final class SrStatus {

    public static final String NEW = "new";
    public static final String ASSIGNED = "assigned";
    public static final String IN_PROGRESS = "in_progress";
    public static final String REASSIGN = "reassign";
    public static final String RESOLVED = "resolved";
    public static final String CLOSED = "closed";
    public static final String ERROR = "error";
    public static final String AI_PENDING = "ai_pending";
    public static final String UNCLASSIFIED = "unclassified";

    private static final Map<String, Set<String>> ALLOWED = Map.of(
            NEW, Set.of(ASSIGNED, ERROR),
            ASSIGNED, Set.of(IN_PROGRESS, REASSIGN, ERROR),
            IN_PROGRESS, Set.of(RESOLVED, REASSIGN, ERROR),
            REASSIGN, Set.of(IN_PROGRESS, ERROR),
            RESOLVED, Set.of(CLOSED),
            ERROR, Set.of(NEW, ASSIGNED),
            AI_PENDING, Set.of(NEW, UNCLASSIFIED),
            UNCLASSIFIED, Set.of(NEW, ASSIGNED)
    );

    private SrStatus() {
    }

    public static void validateTransition(String from, String to) {
        if (CLOSED.equals(from)) {
            throw new IllegalStateException("closed");
        }
        Set<String> allowed = ALLOWED.get(from);
        if (allowed == null || !allowed.contains(to)) {
            throw new IllegalStateException(from + " -> " + to);
        }
    }

    public static List<String> allowedTargets(String from) {
        return ALLOWED.getOrDefault(from, Set.of()).stream().sorted().toList();
    }
}
