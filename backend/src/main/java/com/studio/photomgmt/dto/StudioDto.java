package com.studio.photomgmt.dto;

import com.studio.photomgmt.entity.Studio;
import jakarta.validation.constraints.*;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public class StudioDto {

    @Data
    public static class CreateRequest {
        @NotBlank @Size(max = 150)
        private String studioName;

        @NotBlank @Size(max = 100)
        private String ownerName;

        @NotBlank @Email @Size(max = 100)
        private String email;

        @NotBlank @Size(max = 20)
        private String mobile;

        @Size(max = 255)
        private String address;

        @Size(max = 100)
        private String city;

        @Size(max = 50)
        private String state;

        @Size(max = 15) private String gstNumber;
        @Size(max = 10) private String panNumber;

        private Studio.SubscriptionPlan subscriptionPlan;
        private Integer storageLimitGb;

        /* Admin account that will be auto-created */
        @NotBlank
        private String adminUsername;

        @NotBlank
        private String adminPassword;
    }

    @Data
    public static class UpdateRequest {
        @Size(max = 150) private String studioName;
        @Size(max = 100) private String ownerName;
        @Email @Size(max = 100) private String email;
        @Size(max = 20)  private String mobile;
        @Size(max = 255) private String address;
        @Size(max = 100) private String city;
        @Size(max = 50)  private String state;
        @Size(max = 15)  private String gstNumber;
        @Size(max = 10)  private String panNumber;
        private Studio.StudioStatus status;
        private Studio.SubscriptionPlan subscriptionPlan;
        private Integer storageLimitGb;
    }

    @Data
    public static class Response {
        private Long id;
        private String studioName;
        private String ownerName;
        private String email;
        private String mobile;
        private String address;
        private String city;
        private String state;
        private String logoPath;
        private String gstNumber;
        private String panNumber;
        private Studio.StudioStatus status;
        private Studio.SubscriptionPlan subscriptionPlan;
        private Integer storageLimitGb;
        private BigDecimal storageUsedGb;
        private long totalEmployees;
        private long totalOrders;
        private LocalDateTime createdAt;
        private String adminUsername;   /* set only on create */
        private String adminPassword;   /* set only on create — shown once */
    }

    @Data
    public static class Summary {
        private Long id;
        private String studioName;
        private String ownerName;
        private String email;
        private String mobile;
        private String city;
        private Studio.StudioStatus status;
        private Studio.SubscriptionPlan subscriptionPlan;
        private long totalEmployees;
        private long totalOrders;
        private LocalDateTime createdAt;
    }

    @Data
    public static class StatusUpdate {
        @NotNull
        private Studio.StudioStatus status;
        private String reason;
    }
}
