package io.danuri.itsm.project;

import io.danuri.itsm.common.tenant.CrossTenant;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ProjectRepository extends JpaRepository<Project, UUID> {

    List<Project> findByTenantId(UUID tenantId);

    long countByTenantId(UUID tenantId);

    boolean existsByTenantIdAndCode(UUID tenantId, String code);

    Optional<Project> findByIdAndTenantId(UUID id, UUID tenantId);

    @CrossTenant(reason = "위젯 키는 전역 유니크 — 익명 위젯 SR 등록 시 프로젝트 식별")
    Optional<Project> findByIdAndWidgetKey(UUID id, String widgetKey);

    @CrossTenant(reason = "위젯 세션 발급: 전역 유니크 위젯 키로 프로젝트·테넌트 식별")
    Optional<Project> findByWidgetKey(String widgetKey);
}
