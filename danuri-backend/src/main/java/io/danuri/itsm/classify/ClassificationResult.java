package io.danuri.itsm.classify;

import java.math.BigDecimal;
import java.util.UUID;

/**
 * 분류 결과. layer: 1=키워드, 2=LLM, null=미분류.
 */
public record ClassificationResult(
        boolean matched,
        String category,
        String subCategory,
        UUID suggestedHandlerId,
        BigDecimal confidence,
        Integer layer) {

    public static ClassificationResult unmatched() {
        return new ClassificationResult(false, null, null, null, null, null);
    }

    public static ClassificationResult layer1(ClassificationKeyword rule) {
        return new ClassificationResult(true, rule.getCategory(), rule.getSubCategory(),
                rule.getSuggestedHandlerId(), BigDecimal.valueOf(1.0), 1);
    }
}
