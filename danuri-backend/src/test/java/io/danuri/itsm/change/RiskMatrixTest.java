package io.danuri.itsm.change;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class RiskMatrixTest {

    @ParameterizedTest
    @CsvSource({
            "high,   high,   ECAB",
            "high,   medium, ECAB",
            "high,   low,    CAB",
            "medium, high,   ECAB",
            "medium, medium, CAB",
            "medium, low,    CAB",
            "low,    high,   CAB",
            "low,    medium, CAB",
            "low,    low,    CAB"
    })
    void compute_allNineCells(String impact, String urgency, String expected) {
        assertThat(RiskMatrix.compute(impact, urgency)).isEqualTo(expected);
    }

    @Test
    void compute_invalidLevel_throws() {
        assertThatThrownBy(() -> RiskMatrix.compute("invalid", "high"))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Invalid level");
    }
}
