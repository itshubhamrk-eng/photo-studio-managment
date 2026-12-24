package com.studio.photomgmt.repository;

import com.studio.photomgmt.entity.AssetAssignment;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface AssetAssignmentRepository extends JpaRepository<AssetAssignment, Long> {

    Optional<AssetAssignment> findByAssetIdAndAssignmentStatus(Long assetId, AssetAssignment.AssignmentStatus status);

    Page<AssetAssignment> findByStudioIdOrderByCreatedAtDesc(Long studioId, Pageable pageable);

    Page<AssetAssignment> findByAssetIdOrderByCreatedAtDesc(Long assetId, Pageable pageable);

    Page<AssetAssignment> findByEmployeeIdOrderByCreatedAtDesc(Long employeeId, Pageable pageable);

    @Query("""
        SELECT aa FROM AssetAssignment aa
        WHERE aa.studio.id = :studioId
          AND aa.assignmentStatus = 'ACTIVE'
        ORDER BY aa.assignedDate DESC
        """)
    List<AssetAssignment> findActiveByStudio(Long studioId);

    long countByStudioIdAndAssignmentStatus(Long studioId, AssetAssignment.AssignmentStatus status);

    boolean existsByAssetId(Long assetId);
}
