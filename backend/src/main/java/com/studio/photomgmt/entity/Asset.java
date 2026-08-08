package com.studio.photomgmt.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "assets", indexes = {
    @Index(name = "idx_assets_studio",   columnList = "studio_id"),
    @Index(name = "idx_assets_status",   columnList = "asset_status"),
    @Index(name = "idx_assets_category", columnList = "category"),
    @Index(name = "idx_assets_code",     columnList = "asset_code")
})
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Asset {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "studio_id", nullable = false)
    private Studio studio;

    @Column(name = "asset_code", nullable = false, length = 30)
    private String assetCode;

    @Column(nullable = false, length = 100)
    private String assetName;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private AssetCategory category;

    @Column(length = 100)
    private String brand;

    @Column(length = 100)
    private String model;

    @Column(length = 100)
    private String serialNumber;

    private LocalDate purchaseDate;

    @Column(precision = 12, scale = 2)
    private BigDecimal purchasePrice;

    private LocalDate warrantyExpiryDate;

    @Column(length = 100)
    private String vendorName;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private AssetStatus assetStatus = AssetStatus.AVAILABLE;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private AssetCondition assetCondition = AssetCondition.GOOD;

    @Column(columnDefinition = "TEXT")
    private String remarks;

    @Column(length = 500)
    private String qrCodeData;

    @CreationTimestamp
    @Column(updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    private LocalDateTime updatedAt;

    @Column(length = 50)
    private String createdBy;

    public enum AssetCategory {
        CAMERA, LENS, DRONE, GIMBAL, COMPUTER, STORAGE_DEVICE,
        LIGHTING_EQUIPMENT, AUDIO_EQUIPMENT, ACCESSORIES, OFFICE_EQUIPMENT, OTHER
    }

    public enum AssetStatus {
        AVAILABLE, ASSIGNED, UNDER_REPAIR, LOST, DAMAGED, RETIRED
    }

    public enum AssetCondition {
        EXCELLENT, GOOD, AVERAGE, POOR
    }
}
