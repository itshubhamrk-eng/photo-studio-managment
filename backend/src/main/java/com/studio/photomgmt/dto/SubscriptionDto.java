package com.studio.photomgmt.dto;

import jakarta.validation.constraints.*;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public class SubscriptionDto {

    // ─── Plan Management (System Admin) ─────────────────────────────────────

    @Data
    public static class PlanRequest {
        @NotBlank
        @Size(max = 100)
        private String planName;

        @NotBlank
        @Size(max = 50)
        private String planKey;

        @NotNull
        @DecimalMin("0")
        private BigDecimal price;

        /** Null = ongoing monthly billing. */
        private Integer durationDays;

        /** Null = unlimited. */
        private Integer maxEmployees;

        /** Null = unlimited. */
        private Integer maxOrders;

        /** Null = unlimited. */
        private Integer maxStorageGb;

        private boolean trial;
        private boolean highlight;
        private boolean activeStatus = true;
        private String featuresText;
        private Integer sortOrder = 0;
    }

    @Data
    public static class PlanResponse {
        private Long planId;
        private String planName;
        private String planKey;
        private BigDecimal price;
        private Integer durationDays;
        private Integer maxEmployees;
        private Integer maxOrders;
        private Integer maxStorageGb;
        private boolean activeStatus;
        private boolean trial;
        private boolean highlight;
        private List<String> features;
        private Integer sortOrder;
        private LocalDateTime createdAt;
    }

    // ─── Studio Subscription ─────────────────────────────────────────────────

    @Data
    public static class SubscriptionResponse {
        private Long subscriptionId;
        private Long studioId;
        private String studioName;
        private PlanResponse plan;
        private LocalDate startDate;
        private LocalDate endDate;
        private String status;
        private String paymentStatus;
        private BigDecimal amount;
        private String transactionReference;
        private String adminNotes;
        private Integer daysRemaining;
        private LocalDateTime createdAt;
    }

    /** Returned in login response so the frontend knows what to show. */
    @Data
    public static class SubscriptionStatusInfo {
        private String status;            // ACTIVE | TRIAL | EXPIRED | SUSPENDED | CANCELLED | NONE
        private String planName;
        private LocalDate expiryDate;
        private Integer daysRemaining;
        private boolean showTrialBanner;
        private boolean showExpiryWarning; // within 7 days
        private boolean accessBlocked;    // EXPIRED or SUSPENDED
    }

    /** Usage counts compared to plan limits. */
    @Data
    public static class UsageInfo {
        private int employeeCount;
        private Integer maxEmployees;     // null = unlimited
        private long orderCount;
        private Integer maxOrders;        // null = unlimited
        private BigDecimal storageUsedGb;
        private Integer maxStorageGb;     // null = unlimited
        private boolean employeeLimitReached;
        private boolean orderLimitReached;
        private boolean storageLimitReached;
    }

    // ─── System Admin Operations ──────────────────────────────────────────────

    @Data
    public static class AssignPlanRequest {
        @NotNull
        private Long studioId;

        @NotNull
        private Long planId;

        @NotNull
        private LocalDate startDate;

        @NotNull
        private LocalDate endDate;

        @NotNull
        @DecimalMin("0")
        private BigDecimal amount;

        private String paymentStatus = "PAID";
        private String transactionReference;
        private String adminNotes;
    }

    @Data
    public static class SelfActivateRequest {
        @NotNull
        private Long planId;

        private String transactionReference;
    }

    @Data
    public static class ExtendRequest {
        @NotNull
        @Positive
        private Integer days;

        private String adminNotes;
    }

    @Data
    public static class AdminDashboardStats {
        private long activeSubscriptions;
        private long trialSubscriptions;
        private long expiredSubscriptions;
        private long suspendedSubscriptions;
        private BigDecimal monthlyRevenue;
        private List<SubscriptionResponse> expiringSoon;
    }
}
