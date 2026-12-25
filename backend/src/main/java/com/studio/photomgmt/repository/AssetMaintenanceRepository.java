package com.studio.photomgmt.repository;

import com.studio.photomgmt.entity.AssetMaintenance;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;

@Repository
public interface AssetMaintenanceRepository extends JpaRepository<AssetMaintenance, Long> {

    Page<AssetMaintenance> findByStudioIdOrderByServiceDateDesc(Long studioId, Pageable pageable);

    Page<AssetMaintenance> findByAssetIdOrderByServiceDateDesc(Long assetId, Pageable pageable);

    @Query("SELECT COALESCE(SUM(m.amount), 0) FROM AssetMaintenance m WHERE m.studio.id = :studioId")
    BigDecimal sumMaintenanceCostByStudio(Long studioId);

    @Query("SELECT COALESCE(SUM(m.amount), 0) FROM AssetMaintenance m WHERE m.asset.id = :assetId")
    BigDecimal sumMaintenanceCostByAsset(Long assetId);

    boolean existsByAssetId(Long assetId);
}
