package io.danuri.itsm.notification;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface NotificationRepository extends JpaRepository<Notification, UUID> {

    List<Notification> findByUserIdAndTenantIdOrderByCreatedAtDesc(UUID userId, UUID tenantId);

    long countByUserIdAndTenantIdAndReadAtIsNull(UUID userId, UUID tenantId);

    Optional<Notification> findByIdAndUserId(UUID id, UUID userId);
}
