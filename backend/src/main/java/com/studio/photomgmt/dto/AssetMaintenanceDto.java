package com.studio.photomgmt.dto;

import com.studio.photomgmt.entity.AssetMaintenance;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

public class AssetMaintenanceDto {

    @Data
    public static class CreateRequest {
        @NotNull private Long assetId;
        @NotNull private LocalDate serviceDate;
        @NotNull private AssetMaintenance.ServiceType serviceType;
        @Size(max = 100) private String vendor;
        @DecimalMin("0") private BigDecimal amount;
        private String notes;
    }

    @Data
    public static class UpdateRequest {
        private LocalDate serviceDate;
        private AssetMaintenance.ServiceType serviceType;
        @Size(max = 100) private String vendor;
        @DecimalMin("0") private BigDecimal amount;
        private String notes;
    }

    @Data
    public static class Response {
        private Long id;
        private Long assetId;
        private String assetCode;
        private String assetName;
        private LocalDate serviceDate;
        private AssetMaintenance.ServiceType serviceType;
        private String vendor;
        private BigDecimal amount;
        private String notes;
        private String createdBy;
        private LocalDateTime createdAt;
    }
}
