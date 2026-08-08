package com.studio.photomgmt.repository;

import com.studio.photomgmt.entity.Asset;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Optional;

@Repository
public interface AssetRepository extends JpaRepository<Asset, Long> {

    Optional<Asset> findByAssetCodeAndStudioId(String assetCode, Long studioId);

    boolean existsBySerialNumberAndStudioId(String serialNumber, Long studioId);

    @Query("""
        SELECT a FROM Asset a
        WHERE a.studio.id = :studioId
          AND (:search   IS NULL OR LOWER(a.assetName) LIKE LOWER(CONCAT('%',:search,'%'))
               OR LOWER(a.assetCode) LIKE LOWER(CONCAT('%',:search,'%'))
               OR LOWER(a.brand) LIKE LOWER(CONCAT('%',:search,'%')))
          AND (:category IS NULL OR a.category = :category)
          AND (:status   IS NULL OR a.assetStatus = :status)
        """)
    Page<Asset> filterByStudio(Long studioId, String search,
                               Asset.AssetCategory category,
                               Asset.AssetStatus status,
                               Pageable pageable);

    Page<Asset> findByStudioId(Long studioId, Pageable pageable);

    long countByStudioIdAndAssetStatus(Long studioId, Asset.AssetStatus status);

    long countByStudioId(Long studioId);

    @Query("SELECT COALESCE(SUM(a.purchasePrice), 0) FROM Asset a WHERE a.studio.id = :studioId")
    BigDecimal sumPurchasePriceByStudio(Long studioId);

    @Query("""
        SELECT COUNT(a) FROM Asset a
        WHERE a.studio.id = :studioId
          AND a.warrantyExpiryDate IS NOT NULL
          AND a.warrantyExpiryDate BETWEEN :today AND :expiryDate
        """)
    long countWarrantyExpiringBetween(Long studioId, LocalDate today, LocalDate expiryDate);

    @Query("SELECT MAX(a.assetCode) FROM Asset a WHERE a.studio.id = :studioId AND a.assetCode LIKE :prefix%")
    String findMaxAssetCodeByPrefix(Long studioId, String prefix);
}
