package com.studio.photomgmt.dto;

import com.studio.photomgmt.entity.Expense;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

public class ExpenseDto {

    @Data
    public static class CreateRequest {
        private Long orderId;

        @NotNull
        private Expense.ExpenseCategory category;

        @NotNull @Positive
        private BigDecimal amount;

        @NotNull
        private LocalDate expenseDate;

        private String notes;
    }

    @Data
    public static class Response {
        private Long id;
        private Long orderId;
        private String orderNumber;
        private Expense.ExpenseCategory category;
        private BigDecimal amount;
        private LocalDate expenseDate;
        private String notes;
        private String receiptPath;
        private LocalDateTime createdAt;
    }

    @Data
    public static class CategorySummary {
        private Expense.ExpenseCategory category;
        private BigDecimal totalAmount;
        private long count;
    }
}
