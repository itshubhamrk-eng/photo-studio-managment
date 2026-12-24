package com.studio.photomgmt.dto;

import com.studio.photomgmt.entity.Payment;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

public class PaymentDto {

    @Data
    public static class CreateRequest {
        @NotNull
        private Long orderId;

        @NotNull @Positive
        private BigDecimal amount;

        private LocalDate paymentDate;
        private LocalDate dueDate;
        private Payment.PaymentMode paymentMode;
        private String transactionId;
        private String notes;
    }

    @Data
    public static class UpdateRequest {
        @Positive
        private BigDecimal amount;
        private LocalDate paymentDate;
        private LocalDate dueDate;
        private Payment.PaymentMode paymentMode;
        private Payment.PaymentStatus status;
        private String transactionId;
        private String receiptNumber;
        private String notes;
    }

    @Data
    public static class Response {
        private Long id;
        private Long orderId;
        private String orderNumber;
        private String clientName;
        private BigDecimal amount;
        private LocalDate paymentDate;
        private LocalDate dueDate;
        private Payment.PaymentMode paymentMode;
        private Payment.PaymentStatus status;
        private String transactionId;
        private String receiptNumber;
        private String notes;
        private LocalDateTime createdAt;
    }
}
