package io.danuri.itsm.arch;

import io.danuri.itsm.common.tenant.CrossTenant;
import jakarta.persistence.Entity;
import org.junit.jupiter.api.Test;
import org.springframework.data.jpa.repository.Query;
import org.springframework.beans.factory.annotation.AnnotatedBeanDefinition;
import org.springframework.context.annotation.ClassPathScanningCandidateComponentProvider;
import org.springframework.core.type.filter.AssignableTypeFilter;
import org.springframework.data.repository.Repository;

import java.lang.reflect.Method;
import java.lang.reflect.ParameterizedType;
import java.lang.reflect.Type;
import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * 멀티테넌시 빌드 가드 (MASTER_SPEC §3.4).
 *
 * tenant_id 컬럼을 가진 엔티티의 Repository에 선언된 모든 메서드는
 * 메서드명에 "Tenant"를 포함하거나 {@link CrossTenant}로 명시 예외 처리해야 한다.
 * 누락 시(예: 새 {@code findByStatus(...)}) 빌드 실패 → silent cross-tenant 누출 방지.
 */
class TenantIsolationArchTest {

    private static final String BASE_PACKAGE = "io.danuri.itsm";

    @Test
    void everyTenantScopedRepositoryMethodIsTenantSafe() throws Exception {
        ClassPathScanningCandidateComponentProvider scanner =
                new ClassPathScanningCandidateComponentProvider(false) {
                    @Override
                    protected boolean isCandidateComponent(AnnotatedBeanDefinition beanDefinition) {
                        return beanDefinition.getMetadata().isInterface();
                    }
                };
        scanner.addIncludeFilter(new AssignableTypeFilter(Repository.class));

        List<String> violations = new ArrayList<>();
        int tenantScopedRepos = 0;

        for (var candidate : scanner.findCandidateComponents(BASE_PACKAGE)) {
            Class<?> repo = Class.forName(candidate.getBeanClassName());
            Class<?> entity = resolveEntityType(repo);
            if (entity == null || !hasTenantIdField(entity)) {
                continue; // 테넌트 스코프가 아닌 Repository는 검사 제외
            }
            tenantScopedRepos++;
            for (Method method : repo.getDeclaredMethods()) {
                if (method.isSynthetic()) {
                    continue;
                }
                if (isTenantSafe(method)) {
                    continue;
                }
                violations.add(repo.getSimpleName() + "#" + method.getName());
            }
        }

        // 가드가 실제로 대상 Repository를 찾았는지 보장 (스캔 실패 시 false negative 방지)
        assertThat(tenantScopedRepos)
                .as("테넌트 스코프 Repository가 스캔되어야 함")
                .isGreaterThanOrEqualTo(5);

        assertThat(violations)
                .as("테넌트 스코프 Repository 메서드는 'Tenant' 포함 또는 @CrossTenant(reason=...) 필요")
                .isEmpty();
    }

    /**
     * 메서드가 테넌트 격리를 보장하는지. 다음 중 하나면 안전:
     *  - 이름에 "Tenant" 포함 (tenantId로 필터)
     *  - 이름에 "UserId" 포함 (특정 사용자 스코프 — 사용자는 단일 테넌트 소속)
     *  - @Query가 tenant 조건을 포함
     *  - @CrossTenant로 명시 예외 처리
     */
    private boolean isTenantSafe(Method method) {
        if (method.getName().contains("Tenant") || method.getName().contains("UserId")) {
            return true;
        }
        if (method.isAnnotationPresent(CrossTenant.class)) {
            return true;
        }
        Query query = method.getAnnotation(Query.class);
        return query != null && query.value().toLowerCase().contains("tenant");
    }

    /** Repository가 다루는 @Entity 타입을 제네릭 인터페이스에서 추출. */
    private Class<?> resolveEntityType(Class<?> repository) {
        for (Type generic : repository.getGenericInterfaces()) {
            if (generic instanceof ParameterizedType pt) {
                for (Type arg : pt.getActualTypeArguments()) {
                    if (arg instanceof Class<?> clazz && clazz.isAnnotationPresent(Entity.class)) {
                        return clazz;
                    }
                }
            }
        }
        return null;
    }

    private boolean hasTenantIdField(Class<?> entity) {
        Class<?> current = entity;
        while (current != null && current != Object.class) {
            for (var field : current.getDeclaredFields()) {
                if ("tenantId".equals(field.getName())) {
                    return true;
                }
            }
            current = current.getSuperclass();
        }
        return false;
    }
}
