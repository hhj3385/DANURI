package io.danuri.itsm.sr;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface SrStatusLogRepository extends JpaRepository<SrStatusLog, UUID> {

    List<SrStatusLog> findByTicketIdOrderByCreatedAtAsc(UUID ticketId);
}
