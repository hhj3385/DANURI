package io.danuri.itsm.change;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface WorkLogRepository extends JpaRepository<WorkLog, UUID> {

    List<WorkLog> findByChangeIdOrderByCreatedAtAsc(UUID changeId);
}
