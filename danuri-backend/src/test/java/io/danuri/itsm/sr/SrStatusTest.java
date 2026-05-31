package io.danuri.itsm.sr;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertThrows;

class SrStatusTest {

    @ParameterizedTest
    @CsvSource({
            "new, assigned",
            "new, error",
            "assigned, in_progress",
            "assigned, reassign",
            "assigned, error",
            "in_progress, resolved",
            "in_progress, reassign",
            "in_progress, error",
            "reassign, in_progress",
            "reassign, error",
            "resolved, closed",
            "error, new",
            "error, assigned",
            "ai_pending, new",
            "ai_pending, unclassified",
            "unclassified, new",
            "unclassified, assigned"
    })
    void allowedTransitions_noException(String from, String to) {
        assertDoesNotThrow(() -> SrStatus.validateTransition(from, to));
    }

    @ParameterizedTest
    @CsvSource({
            "new, resolved",
            "new, closed",
            "new, in_progress",
            "assigned, resolved",
            "assigned, closed",
            "resolved, in_progress",
            "closed, new",
            "closed, assigned",
            "closed, error"
    })
    void disallowedTransitions_throwException(String from, String to) {
        assertThrows(IllegalStateException.class, () -> SrStatus.validateTransition(from, to));
    }
}
