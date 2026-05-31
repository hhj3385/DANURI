package io.danuri.itsm.change;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface CabSessionRepository extends JpaRepository<CabSession, UUID> {

    List<CabSession> findByChangeIdOrderByCreatedAtDesc(UUID changeId);

    Optional<CabSession> findTopByChangeIdOrderByCreatedAtDesc(UUID changeId);
}
