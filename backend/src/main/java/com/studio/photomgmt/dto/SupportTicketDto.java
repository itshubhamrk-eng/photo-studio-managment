package com.studio.photomgmt.dto;

import com.studio.photomgmt.entity.SupportTicket;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

public class SupportTicketDto {

    @Data
    public static class CreateRequest {
        @NotBlank
        private String subject;

        @NotBlank
        private String description;

        @NotNull
        private SupportTicket.TicketCategory category;

        @NotNull
        private SupportTicket.TicketPriority priority;
    }

    @Data
    public static class UpdateStatusRequest {
        @NotNull
        private SupportTicket.TicketStatus status;
    }

    @Data
    public static class AssignRequest {
        private Long assignedToId;
    }

    @Data
    public static class ReplyRequest {
        @NotBlank
        private String message;
        private boolean internal;
    }

    @Data
    public static class Response {
        private Long id;
        private String ticketNumber;
        private Long studioId;
        private String studioName;
        private Long createdById;
        private String createdByName;
        private String createdByUsername;
        private String subject;
        private String description;
        private SupportTicket.TicketCategory category;
        private SupportTicket.TicketPriority priority;
        private SupportTicket.TicketStatus status;
        private Long assignedToId;
        private String assignedToName;
        private LocalDateTime firstResponseAt;
        private LocalDateTime resolvedAt;
        private LocalDateTime closedAt;
        private LocalDateTime createdAt;
        private LocalDateTime updatedAt;
        private List<ReplyResponse> replies;
        private int replyCount;
    }

    @Data
    public static class SummaryResponse {
        private Long id;
        private String ticketNumber;
        private Long studioId;
        private String studioName;
        private String createdByName;
        private String subject;
        private SupportTicket.TicketCategory category;
        private SupportTicket.TicketPriority priority;
        private SupportTicket.TicketStatus status;
        private String assignedToName;
        private int replyCount;
        private LocalDateTime createdAt;
        private LocalDateTime updatedAt;
    }

    @Data
    public static class ReplyResponse {
        private Long id;
        private Long repliedById;
        private String repliedByName;
        private String repliedByUsername;
        private boolean systemAdmin;
        private String message;
        private boolean internal;
        private LocalDateTime createdAt;
        private List<AttachmentResponse> attachments;
    }

    @Data
    public static class AttachmentResponse {
        private Long id;
        private String fileName;
        private String fileUrl;
        private Long fileSize;
        private String contentType;
        private boolean image;
        private boolean video;
        private LocalDateTime uploadedAt;
    }

    @Data
    @Builder
    public static class StatsResponse {
        private long total;
        private long newCount;
        private long openCount;
        private long inProgressCount;
        private long waitingCount;
        private long resolvedCount;
        private long closedCount;
        private long criticalCount;
        private long highCount;
    }
}
