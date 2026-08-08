package com.studio.photomgmt.repository;

import com.studio.photomgmt.entity.Studio;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface StudioRepository extends JpaRepository<Studio, Long> {

    Optional<Studio> findByEmail(String email);

    boolean existsByEmail(String email);

    Page<Studio> findByStatus(Studio.StudioStatus status, Pageable pageable);

    @Query("""
        SELECT s FROM Studio s
        WHERE (:search IS NULL OR :search = ''
               OR LOWER(s.studioName) LIKE LOWER(CONCAT('%', :search, '%'))
               OR LOWER(s.ownerName)  LIKE LOWER(CONCAT('%', :search, '%'))
               OR LOWER(s.email)      LIKE LOWER(CONCAT('%', :search, '%')))
        """)
    Page<Studio> searchStudios(String search, Pageable pageable);

    long countByStatus(Studio.StudioStatus status);

    @Query("SELECT COUNT(u) FROM User u WHERE u.studio.id = :studioId")
    long countUsersByStudio(Long studioId);

    @Query("SELECT COALESCE(SUM(s.storageUsedGb), 0) FROM Studio s")
    java.math.BigDecimal sumStorageUsedGb();

    @Query("SELECT COALESCE(SUM(s.storageLimitGb), 0) FROM Studio s")
    Long sumStorageLimitGb();

    @Query("SELECT COUNT(s) FROM Studio s WHERE MONTH(s.createdAt) = :month AND YEAR(s.createdAt) = :year")
    long countCreatedInMonth(int month, int year);
}
