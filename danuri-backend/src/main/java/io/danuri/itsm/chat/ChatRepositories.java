package io.danuri.itsm.chat;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

interface ChatRoomRepository extends JpaRepository<ChatRoom, UUID> {

    @Query("""
        select r from ChatRoom r
        where r.tenantId = :tenantId
          and r.id in (select m.roomId from ChatRoomMember m where m.userId = :userId)
        order by r.createdAt desc
        """)
    List<ChatRoom> findRoomsForUser(@Param("tenantId") UUID tenantId, @Param("userId") UUID userId);

    Optional<ChatRoom> findByIdAndTenantId(UUID id, UUID tenantId);
}

interface ChatRoomMemberRepository extends JpaRepository<ChatRoomMember, UUID> {
    Optional<ChatRoomMember> findByRoomIdAndUserId(UUID roomId, UUID userId);
    List<ChatRoomMember> findByRoomId(UUID roomId);
}

interface ChatMessageRepository extends JpaRepository<ChatMessage, UUID> {
    List<ChatMessage> findByRoomIdOrderByCreatedAtAsc(UUID roomId);

    @Query("""
        select m from ChatMessage m
        where m.roomId = :roomId
        order by m.createdAt desc
        limit 1
        """)
    Optional<ChatMessage> findLatest(@Param("roomId") UUID roomId);

    long countByRoomIdAndCreatedAtAfter(UUID roomId, java.time.Instant after);
}
