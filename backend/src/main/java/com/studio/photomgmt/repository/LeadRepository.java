package com.studio.photomgmt.repository;

import com.studio.photomgmt.entity.Lead;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

@Repository
public interface LeadRepository extends JpaRepository<Lead, Long> {

    Page<Lead> findByStudioId(Long studioId, Pageable pageable);

    @Query("""
        SELECT l FROM Lead l
        WHERE l.studio.id = :studioId
          AND (:status IS NULL OR l.status = :status)
          AND (:source IS NULL OR l.source = :source)
        ORDER BY l.createdAt DESC
        """)
    Page<Lead> filterByStudio(Long studioId, Lead.LeadStatus status, Lead.LeadSource source, Pageable pageable);

    @Query("""
        SELECT l FROM Lead l
        WHERE l.studio.id = :studioId
          AND (LOWER(l.name)  LIKE LOWER(CONCAT('%', :search, '%'))
            OR l.mobile       LIKE CONCAT('%', :search, '%')
            OR LOWER(l.email) LIKE LOWER(CONCAT('%', :search, '%')))
        """)
    Page<Lead> searchByStudio(Long studioId, String search, Pageable pageable);

    long countByStudioId(Long studioId);

    long countByStudioIdAndStatus(Long studioId, Lead.LeadStatus status);

    @Query("SELECT COUNT(l) FROM Lead l WHERE l.studio.id = :studioId AND l.createdAt >= :start AND l.createdAt < :end")
    long countTodaysInquiries(Long studioId, java.time.LocalDateTime start, java.time.LocalDateTime end);
}
