package io.danuri.itsm.change;

public enum RiskMatrix {;

    // MASTER_SPEC §3.2 매트릭스
    // 행: Impact(영향도), 열: Urgency(긴급도)
    private static final String[][] ROUTING = {
        // HIGH urgency | MEDIUM urgency | LOW urgency
        { "ECAB", "ECAB", "CAB"  },  // HIGH impact
        { "ECAB", "CAB",  "CAB"  },  // MEDIUM impact
        { "CAB",  "CAB",  "CAB"  },  // LOW impact
    };

    public static String compute(String impact, String urgency) {
        int i = levelIndex(impact);
        int j = levelIndex(urgency);
        return ROUTING[i][j];
    }

    private static int levelIndex(String level) {
        return switch (level.toLowerCase()) {
            case "high"   -> 0;
            case "medium" -> 1;
            case "low"    -> 2;
            default -> throw new IllegalArgumentException("Invalid level: " + level);
        };
    }
}
