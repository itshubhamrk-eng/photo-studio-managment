package com.studio.photomgmt.repository;

import com.studio.photomgmt.entity.PhotographyPackage;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PhotographyPackageRepository extends JpaRepository<PhotographyPackage, Long> {

    Page<PhotographyPackage> findByStudioId(Long studioId, Pageable pageable);

    List<PhotographyPackage> findByStudioIdAndActiveTrueOrderBySortOrderAscNameAsc(Long studioId);

    boolean existsByStudioIdAndNameIgnoreCase(Long studioId, String name);

    boolean existsByStudioIdAndNameIgnoreCaseAndIdNot(Long studioId, String name, Long id);

    long countByStudioId(Long studioId);

    @Query("""
        SELECT p FROM PhotographyPackage p
        WHERE p.studio.id = :studioId
          AND LOWER(p.name) LIKE LOWER(CONCAT('%', :search, '%'))
        """)
    Page<PhotographyPackage> searchByStudio(Long studioId, String search, Pageable pageable);
}
