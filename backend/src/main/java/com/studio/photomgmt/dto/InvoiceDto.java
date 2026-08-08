package com.studio.photomgmt.dto;

import com.studio.photomgmt.entity.Order;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

public class InvoiceDto {

    @Data
    public static class GenerateRequest {
        @DecimalMin("0") @DecimalMax("100")
        private BigDecimal gstPercent;
    }

    @Data
    public static class Response {
        private Long id;
        private Long orderId;
        private String orderNumber;
        private String clientName;
        private Order.EventType eventType;
        private String invoiceNumber;
        private LocalDate invoiceDate;
        private BigDecimal gstPercent;
        private BigDecimal taxableAmount;
        private BigDecimal cgstAmount;
        private BigDecimal sgstAmount;
        private BigDecimal igstAmount;
        private BigDecimal totalAmount;
        private LocalDateTime createdAt;
    }
}
