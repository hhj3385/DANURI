package io.danuri.itsm.change;

import io.danuri.itsm.common.exception.BusinessException;

import java.util.Collections;
import java.util.EnumMap;
import java.util.EnumSet;
import java.util.Map;
import java.util.Set;

public enum ChgStatus {
    PLAN, RISK_ASSESS, CAB_PENDING, ECAB_PENDING, REPLAN,
    APPROVED, IN_WORK, IN_TEST, REWORK, DEPLOYING, CLOSED, CANCELLED;

    private static final Map<ChgStatus, Set<ChgStatus>> TRANSITIONS;

    static {
        Map<ChgStatus, Set<ChgStatus>> m = new EnumMap<>(ChgStatus.class);
        m.put(PLAN,         EnumSet.of(RISK_ASSESS, CANCELLED));
        m.put(RISK_ASSESS,  EnumSet.of(CAB_PENDING, ECAB_PENDING, REPLAN));
        m.put(CAB_PENDING,  EnumSet.of(APPROVED, REPLAN));
        m.put(ECAB_PENDING, EnumSet.of(APPROVED, REPLAN));
        m.put(REPLAN,       EnumSet.of(RISK_ASSESS, CANCELLED));
        m.put(APPROVED,     EnumSet.of(IN_WORK));
        m.put(IN_WORK,      EnumSet.of(IN_TEST));
        m.put(IN_TEST,      EnumSet.of(DEPLOYING, REWORK));
        m.put(REWORK,       EnumSet.of(IN_TEST));
        m.put(DEPLOYING,    EnumSet.of(CLOSED));
        m.put(CLOSED,       EnumSet.noneOf(ChgStatus.class));
        m.put(CANCELLED,    EnumSet.noneOf(ChgStatus.class));
        TRANSITIONS = Collections.unmodifiableMap(m);
    }

    public void validateTransition(ChgStatus to) {
        if (!TRANSITIONS.getOrDefault(this, EnumSet.noneOf(ChgStatus.class)).contains(to)) {
            throw new BusinessException("INVALID_CHG_TRANSITION",
                String.format("변경 상태 전환 불가: %s → %s", this, to),
                org.springframework.http.HttpStatus.BAD_REQUEST);
        }
    }

    public boolean isLoopback(ChgStatus to) {
        return to == REPLAN || to == REWORK;
    }

    public static ChgStatus from(String value) {
        try {
            return ChgStatus.valueOf(value.toUpperCase());
        } catch (IllegalArgumentException e) {
            throw BusinessException.badRequest("INVALID_CHG_STATUS", "유효하지 않은 변경 상태: " + value);
        }
    }
}
