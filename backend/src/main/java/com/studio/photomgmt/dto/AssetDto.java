package com.studio.photomgmt.dto;

import com.studio.photomgmt.entity.Asset;
import jakarta.validation.constraints.*;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

public class AssetDto {

    @Data
    public static class CreateRequest {
        @NotBlank @Size(max = 100)
        private String assetName;

        @NotNull
        private Asset.AssetCategory category;

        @Size(max = 100) private String brand;
        @Size(max = 100) private String model;
        @Size(max = 100) private String serialNumber;

        private LocalDate purchaseDate;

        @DecimalMin("0")
        private BigDecimal purchasePrice;

        private LocalDate warrantyExpiryDate;

        @Size(max = 100) private String vendorName;

        private Asset.AssetStatus assetStatus;
        private Asset.AssetCondition assetCondition;

        private String remarks;
    }

    @Data
    public static class UpdateRequest {
        @Size(max = 100) private String assetName;
        private Asset.AssetCategory category;
        @Size(max = 100) private String brand;
        @Size(max = 100) private String model;
        @Size(max = 100) private String serialNumber;
        private LocalDate purchaseDate;
        @DecimalMin("0") private BigDecimal purchasePrice;
        private LocalDate warrantyExpiryDate;
        @Size(max = 100) private String vendorName;
        private Asset.AssetStatus assetStatus;
        private Asset.AssetCondition assetCondition;
        private String remarks;
    }

    @Data
    public static class Response {
        private Long id;
        private Long studioId;
        private String assetCode;
        private String assetName;
        private Asset.AssetCategory category;
        private String brand;
        private String model;
        private String serialNumber;
        private LocalDate purchaseDate;
        private BigDecimal purchasePrice;
        private LocalDate warrantyExpiryDate;
        private String vendorName;
        private Asset.AssetStatus assetStatus;
        private Asset.AssetCondition assetCondition;
        private String remarks;
        private String qrCodeData;
        private LocalDateTime createdAt;
        private LocalDateTime updatedAt;
        private String createdBy;
    }

    @Data
    public static class DashboardStats {
        private long totalAssets;
        private long availableAssets;
        private long assignedAssets;
        private long underRepairAssets;
        private long lostAssets;
        private long damagedAssets;
        private long retiredAssets;
        private BigDecimal totalAssetValue;
        private long warrantyExpiringIn30Days;
    }
}
