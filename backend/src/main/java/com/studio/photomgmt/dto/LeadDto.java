package com.studio.photomgmt.dto;

import com.studio.photomgmt.entity.Lead;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public class LeadDto {

    /** Submitted from the public website inquiry form — no authentication. */
    @Data
    public static class WebsiteInquiryRequest {
        @NotBlank
        private String name;

        @NotBlank
        @Pattern(regexp = "^[6-9]\\d{9}$", message = "Invalid mobile number")
        private String mobile;

        @Email
        private String email;

        private Lead.EventType eventType;
        private LocalDate eventDate;
        private String location;
        private BigDecimal budget;
        private String message;
    }

    /** Manual/internal lead creation by studio staff. */
    @Data
    public static class CreateRequest {
        @NotBlank
        private String name;

        @NotBlank
        @Pattern(regexp = "^[6-9]\\d{9}$", message = "Invalid mobile number")
        private String mobile;

        @Email
        private String email;

        private Lead.LeadSource source = Lead.LeadSource.MANUAL;
        private Lead.EventType eventType;
        private LocalDate eventDate;
        private String location;
        private BigDecimal budget;
        private String message;
    }

    @Data
    public static class UpdateStatusRequest {
        private Lead.LeadStatus status;
        private String notes;
    }

    @Data
    public static class AssignRequest {
        private Long assignedToId;
    }

    @Data
    public static class AddFollowUpRequest {
        @NotBlank
        private String notes;
        private Lead.LeadStatus statusAfter;
        private LocalDate nextFollowUpDate;
    }

    @Data
    public static class SummaryResponse {
        private Long id;
        private String name;
        private String mobile;
        private String email;
        private Lead.LeadSource source;
        private Lead.EventType eventType;
        private LocalDate eventDate;
        private String location;
        private BigDecimal budget;
        private Lead.LeadStatus status;
        private String assignedToName;
        private int followUpCount;
        private LocalDateTime createdAt;
        private LocalDateTime updatedAt;
    }

    @Data
    public static class Response {
        private Long id;
        private Long studioId;
        private String name;
        private String mobile;
        private String email;
        private Lead.LeadSource source;
        private Lead.EventType eventType;
        private LocalDate eventDate;
        private String location;
        private BigDecimal budget;
        private String message;
        private Lead.LeadStatus status;
        private Long assignedToId;
        private String assignedToName;
        private LocalDateTime assignedAt;
        private String assignedByName;
        private List<FollowUpResponse> followUps;
        private Long convertedOrderId;
        private Long convertedClientId;
        private LocalDateTime convertedAt;
        private LocalDateTime createdAt;
        private LocalDateTime updatedAt;
    }

    @Data
    public static class FollowUpResponse {
        private Long id;
        private String notes;
        private Lead.LeadStatus statusAfter;
        private LocalDate nextFollowUpDate;
        private String createdByName;
        private LocalDateTime createdAt;
    }

    @Data
    public static class StatsResponse {
        private long total;
        private long newCount;
        private long contactedCount;
        private long followUpCount;
        private long quotationSentCount;
        private long confirmedCount;
        private long convertedCount;
        private long lostCount;
        private long todayInquiries;
        private long pendingFollowUps;
    }

    @Data
    public static class ConvertResponse {
        private Long leadId;
        private Long clientId;
        private Long orderId;
        private String message;
    }
}
