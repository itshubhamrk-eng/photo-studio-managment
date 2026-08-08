package com.studio.photomgmt.dto;

import com.studio.photomgmt.entity.Asset;
import com.studio.photomgmt.entity.AssetAssignment;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.time.LocalDate;
import java.time.LocalDateTime;

public class AssetAssignmentDto {

    @Data
    public static class AssignRequest {
        @NotNull private Long assetId;
        @NotNull private Long employeeId;
        @NotNull private LocalDate assignedDate;
        private LocalDate expectedReturnDate;
        private String assignmentRemarks;
    }

    @Data
    public static class ReturnRequest {
        @NotNull private LocalDate actualReturnDate;
        private Asset.AssetCondition conditionOnReturn;
        private String returnRemarks;
    }

    @Data
    public static class Response {
        private Long id;
        private Long assetId;
        private String assetCode;
        private String assetName;
        private Asset.AssetCategory assetCategory;
        private Long employeeId;
        private String employeeCode;
        private String employeeName;
        private LocalDate assignedDate;
        private LocalDate expectedReturnDate;
        private LocalDate actualReturnDate;
        private AssetAssignment.AssignmentStatus assignmentStatus;
        private String assignmentRemarks;
        private String returnRemarks;
        private Asset.AssetCondition conditionOnReturn;
        private String assignedBy;
        private LocalDateTime createdAt;
    }
}
