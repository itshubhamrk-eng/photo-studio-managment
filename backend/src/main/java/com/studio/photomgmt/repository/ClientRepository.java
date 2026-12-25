package com.studio.photomgmt.repository;

import com.studio.photomgmt.entity.Client;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface ClientRepository extends JpaRepository<Client, Long> {

    Optional<Client> findByEmail(String email);

    /* ── Tenant-scoped ─────────────────────────────────────── */

    Page<Client> findByStudioId(Long studioId, Pageable pageable);

    long countByStudioId(Long studioId);

    Optional<Client> findFirstByStudioIdAndMobile(Long studioId, String mobile);

    boolean existsByStudioIdAndMobile(Long studioId, String mobile);

    boolean existsByStudioIdAndMobileAndIdNot(Long studioId, String mobile, Long id);

    @Query("""
        SELECT c FROM Client c
        WHERE c.studio.id = :studioId
          AND (LOWER(c.name)   LIKE LOWER(CONCAT('%', :search, '%'))
            OR c.mobile        LIKE CONCAT('%', :search, '%')
            OR LOWER(c.email)  LIKE LOWER(CONCAT('%', :search, '%'))
            OR LOWER(c.city)   LIKE LOWER(CONCAT('%', :search, '%')))
        """)
    Page<Client> searchByStudio(Long studioId, String search, Pageable pageable);

    /* ── Platform-wide search (SYSTEM_ADMIN only) ──────────── */
    @Query("""
        SELECT c FROM Client c
        WHERE LOWER(c.name)   LIKE LOWER(CONCAT('%', :search, '%'))
           OR c.mobile        LIKE CONCAT('%', :search, '%')
           OR LOWER(c.email)  LIKE LOWER(CONCAT('%', :search, '%'))
           OR LOWER(c.city)   LIKE LOWER(CONCAT('%', :search, '%'))
        """)
    Page<Client> searchClients(String search, Pageable pageable);
}
