package com.studio.photomgmt.dto;

import com.studio.photomgmt.entity.Order;
import com.studio.photomgmt.entity.WorkflowStatus;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import lombok.EqualsAndHashCode;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public class WorkflowDto {

    /** The next piece of work on a booking: what, who, by when, and what needs attention. */
    @Data
    public static class Task {
        private Long orderId;
        private String orderNumber;
        private Order.OrderStatus orderStatus;
        private String clientName;
        private Order.EventType eventType;
        private LocalDate eventDate;
        private WorkflowStatus.WorkflowStage currentStage;
        private String currentStageLabel;
        /** Null once delivered. */
        private String task;
        private WorkflowStatus.WorkflowStage nextStage;
        private Long ownerId;
        private String ownerName;
        private LocalDate dueDate;
        /** Days past the due date; 0 when not late. */
        private long daysLate;
        private List<String> warnings;
        private LocalDateTime deliveredAt;
    }

    @Data
    @EqualsAndHashCode(callSuper = true)
    public static class Response extends Task {
        private Long id;
        private int currentStep;
        private LocalDateTime shootCompletedAt;
        private LocalDateTime photosCopiedAt;
        private LocalDateTime uploadedForSelectionAt;
        private LocalDateTime clientSelectedAt;
        private LocalDateTime sentForEditingAt;
        private LocalDateTime editingCompletedAt;
        private LocalDateTime albumDesigningAt;
        private LocalDateTime printingAt;
        private String assignedEditorName;
        private boolean albumIncluded;
        private LocalDateTime backupConfirmedAt;
        private String backupConfirmedBy;
        /** Money fields are null for callers who may not see finance. */
        private BigDecimal totalAmount;
        private BigDecimal paidAmount;
        private BigDecimal balanceAmount;
        private List<NoteResponse> notes;
    }

    @Data
    public static class TaskList {
        /** True when the list covers the whole studio, false when only the caller's own work. */
        private boolean wholeStudio;
        private List<Task> open;
        /** Delivered in the last 30 days; managers only. */
        private List<Task> delivered;
    }

    @Data
    public static class UpdateStageRequest {
        @NotNull
        private WorkflowStatus.WorkflowStage stage;
        private String note;
        /** Required to reach PHOTOS_COPIED: two copies of the photos exist. */
        private boolean backupConfirmed;
        /** Owner only: deliver although the balance is not cleared. Needs a note. */
        private boolean override;
    }

    @Data
    public static class ConfirmRequest {
        private String note;
        /** Owner only: confirm although no advance is recorded. Needs a note. */
        private boolean override;
    }

    /** Null fields are left unchanged. */
    @Data
    public static class PlanRequest {
        private Long ownerId;
        private LocalDate dueDate;
        private Boolean albumIncluded;
    }

    @Data
    public static class TeamMember {
        private Long id;
        private String name;
        private String role;
    }

    @Data
    public static class NoteResponse {
        private Long id;
        private WorkflowStatus.WorkflowStage stage;
        private String note;
        private String createdBy;
        private LocalDateTime createdAt;
    }
}
