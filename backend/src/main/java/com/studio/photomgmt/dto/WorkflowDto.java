package com.studio.photomgmt.dto;

import com.studio.photomgmt.entity.WorkflowStatus;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

public class WorkflowDto {

    @Data
    public static class Response {
        private Long id;
        private Long orderId;
        private String orderNumber;
        private WorkflowStatus.WorkflowStage currentStage;
        private int currentStep;
        private String currentStageLabel;
        private LocalDateTime shootCompletedAt;
        private LocalDateTime photosCopiedAt;
        private LocalDateTime uploadedForSelectionAt;
        private LocalDateTime clientSelectedAt;
        private LocalDateTime sentForEditingAt;
        private LocalDateTime editingCompletedAt;
        private LocalDateTime albumDesigningAt;
        private LocalDateTime printingAt;
        private LocalDateTime deliveredAt;
        private String assignedEditorName;
        private List<NoteResponse> notes;
    }

    @Data
    public static class UpdateStageRequest {
        private WorkflowStatus.WorkflowStage stage;
        private String note;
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
