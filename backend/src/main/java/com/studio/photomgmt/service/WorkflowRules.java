package com.studio.photomgmt.service;

import com.studio.photomgmt.entity.Order;
import com.studio.photomgmt.entity.Order.OrderStatus;
import com.studio.photomgmt.entity.WorkflowStatus;
import com.studio.photomgmt.entity.WorkflowStatus.WorkflowStage;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

/** The studio's standard process: what comes next at each stage, how long it gets, and what must be paid. */
final class WorkflowRules {

    static final int ENQUIRY_DAYS = 7;
    static final int CREW_CHECK_DAYS = 7;
    private static final BigDecimal AT_BOOKING = new BigDecimal("0.30");
    private static final BigDecimal AFTER_SHOOT = new BigDecimal("0.70");

    private WorkflowRules() {}

    static OrderStatus statusFor(WorkflowStage stage) {
        return switch (stage) {
            case BOOKING_CONFIRMED -> OrderStatus.CONFIRMED;
            case SHOOT_COMPLETED, PHOTOS_COPIED -> OrderStatus.SHOOT_COMPLETED;
            case UPLOADED_FOR_SELECTION -> OrderStatus.SELECTION_PENDING;
            case CLIENT_SELECTED_PHOTOS, SENT_FOR_EDITING, EDITING_COMPLETED -> OrderStatus.EDITING;
            case ALBUM_DESIGNING -> OrderStatus.ALBUM_DESIGNING;
            case PRINTING -> OrderStatus.PRINTING;
            case DELIVERED -> OrderStatus.DELIVERED;
        };
    }

    /** Stage to use when only the order status is known. */
    static WorkflowStage stageFor(OrderStatus status) {
        return switch (status) {
            case INQUIRY, CONFIRMED, CANCELLED -> WorkflowStage.BOOKING_CONFIRMED;
            case SHOOT_COMPLETED -> WorkflowStage.SHOOT_COMPLETED;
            case SELECTION_PENDING -> WorkflowStage.UPLOADED_FOR_SELECTION;
            case EDITING -> WorkflowStage.SENT_FOR_EDITING;
            case ALBUM_DESIGNING -> WorkflowStage.ALBUM_DESIGNING;
            case PRINTING -> WorkflowStage.PRINTING;
            case DELIVERED -> WorkflowStage.DELIVERED;
        };
    }

    /** The stage that finishing the current task leads to; null when the booking is delivered. */
    static WorkflowStage next(WorkflowStatus ws) {
        WorkflowStage current = ws.getCurrentStage();
        if (current == WorkflowStage.DELIVERED) return null;
        if (current == WorkflowStage.EDITING_COMPLETED && !ws.hasAlbum()) return WorkflowStage.DELIVERED;
        return WorkflowStage.values()[current.ordinal() + 1];
    }

    static String task(WorkflowStatus ws) {
        if (ws.getOrder().getStatus() == OrderStatus.INQUIRY) return "Confirm booking and collect advance";
        return switch (ws.getCurrentStage()) {
            case BOOKING_CONFIRMED -> "Do the shoot";
            case SHOOT_COMPLETED -> "Copy photos to two places";
            case PHOTOS_COPIED -> "Sort photos and upload previews";
            case UPLOADED_FOR_SELECTION -> "Customer to select photos";
            case CLIENT_SELECTED_PHOTOS -> "Send selected photos for editing";
            case SENT_FOR_EDITING -> "Edit photos and check quality";
            case EDITING_COMPLETED -> ws.hasAlbum() ? "Start album design" : "Collect balance and deliver";
            case ALBUM_DESIGNING -> "Design album and get customer approval";
            case PRINTING -> "Print, check, collect balance and deliver";
            case DELIVERED -> null;
        };
    }

    static LocalDate defaultDue(WorkflowStatus ws) {
        Order order = ws.getOrder();
        WorkflowStage stage = ws.getCurrentStage();
        if (stage == WorkflowStage.DELIVERED) return null;
        LocalDateTime reached = ws.reachedAt(stage);
        if (reached == null) reached = ws.getCreatedAt();
        LocalDate since = reached != null ? reached.toLocalDate() : LocalDate.now();
        if (order.getStatus() == OrderStatus.INQUIRY) return since.plusDays(ENQUIRY_DAYS);
        if (stage == WorkflowStage.BOOKING_CONFIRMED) return order.getEventDate();
        return since.plusDays(switch (stage) {
            case PHOTOS_COPIED -> 3;
            case UPLOADED_FOR_SELECTION, SENT_FOR_EDITING -> 10;
            case CLIENT_SELECTED_PHOTOS -> 1;
            case EDITING_COMPLETED -> ws.hasAlbum() ? 1 : 2;
            case ALBUM_DESIGNING -> 7;
            case PRINTING -> 12;
            default -> 0;
        });
    }

    /** What the client should have paid by now, given the total. */
    static BigDecimal expectedPaid(WorkflowStatus ws, BigDecimal total) {
        return total.multiply(ws.getCurrentStage() == WorkflowStage.BOOKING_CONFIRMED ? AT_BOOKING : AFTER_SHOOT);
    }
}
