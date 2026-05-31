package io.danuri.itsm.change;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface ChangeStatusLogRepository extends JpaRepository<ChangeStatusLog, UUID> {

    List<ChangeStatusLog> findByChangeIdOrderByCreatedAtAsc(UUID changeId);
}
