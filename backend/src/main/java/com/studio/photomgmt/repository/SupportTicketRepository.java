package com.studio.photomgmt.repository;

import com.studio.photomgmt.entity.SupportTicket;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface SupportTicketRepository extends JpaRepository<SupportTicket, Long> {

    /* ── Studio-scoped queries ──────────────────────────────── */

    @Query(value = """
        SELECT t FROM SupportTicket t
        WHERE t.studio.id = :studioId
          AND (:status   IS NULL OR t.status   = :status)
          AND (:priority IS NULL OR t.priority = :priority)
          AND (:category IS NULL OR t.category = :category)
        """,
        countQuery = """
        SELECT COUNT(t) FROM SupportTicket t
        WHERE t.studio.id = :studioId
          AND (:status   IS NULL OR t.status   = :status)
          AND (:priority IS NULL OR t.priority = :priority)
          AND (:category IS NULL OR t.category = :category)
        """)
    Page<SupportTicket> filterByStudio(
            @Param("studioId") Long studioId,
            @Param("status")   SupportTicket.TicketStatus status,
            @Param("priority") SupportTicket.TicketPriority priority,
            @Param("category") SupportTicket.TicketCategory category,
            Pageable pageable);

    long countByStudioId(Long studioId);
    long countByStudioIdAndStatus(Long studioId, SupportTicket.TicketStatus status);

    /* ── Platform-wide (SYSTEM_ADMIN) ──────────────────────── */

    @Query(value = """
        SELECT t FROM SupportTicket t
        WHERE (:studioId IS NULL OR t.studio.id = :studioId)
          AND (:status   IS NULL OR t.status    = :status)
          AND (:priority IS NULL OR t.priority  = :priority)
          AND (:category IS NULL OR t.category  = :category)
        """,
        countQuery = """
        SELECT COUNT(t) FROM SupportTicket t
        WHERE (:studioId IS NULL OR t.studio.id = :studioId)
          AND (:status   IS NULL OR t.status    = :status)
          AND (:priority IS NULL OR t.priority  = :priority)
          AND (:category IS NULL OR t.category  = :category)
        """)
    Page<SupportTicket> filterAll(
            @Param("studioId") Long studioId,
            @Param("status")   SupportTicket.TicketStatus status,
            @Param("priority") SupportTicket.TicketPriority priority,
            @Param("category") SupportTicket.TicketCategory category,
            Pageable pageable);

    long countByStatus(SupportTicket.TicketStatus status);
    long countByPriority(SupportTicket.TicketPriority priority);
    long countByPriorityAndStatusNot(SupportTicket.TicketPriority priority, SupportTicket.TicketStatus status);
}
