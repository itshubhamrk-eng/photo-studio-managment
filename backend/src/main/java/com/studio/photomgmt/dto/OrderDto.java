package com.studio.photomgmt.dto;

import com.studio.photomgmt.entity.Order;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public class OrderDto {

    @Data
    public static class CreateRequest {
        @NotNull
        private Long clientId;

        @NotNull
        private Order.EventType eventType;

        @NotNull
        private LocalDate eventDate;

        private String location;
        private String venue;
        private String packageName;

        private BigDecimal totalAmount;
        private BigDecimal advanceAmount;

        private String notes;

        private List<Long> photographerIds;
    }

    @Data
    public static class UpdateRequest {
        private Order.EventType eventType;
        private LocalDate eventDate;
        private String location;
        private String venue;
        private String packageName;
        private BigDecimal totalAmount;
        private BigDecimal advanceAmount;
        private Order.OrderStatus status;
        private String notes;
        private List<Long> photographerIds;
    }

    @Data
    public static class Response {
        private Long id;
        private String orderNumber;
        private ClientDto.Response client;
        private Order.EventType eventType;
        private LocalDate eventDate;
        private String location;
        private String venue;
        private String packageName;
        private BigDecimal totalAmount;
        private BigDecimal advanceAmount;
        private BigDecimal pendingAmount;
        private Order.OrderStatus status;
        private String notes;
        private List<UserDto.Response> photographers;
        private WorkflowDto.Response workflow;
        private LocalDateTime createdAt;
    }

    @Data
    public static class SummaryResponse {
        private Long id;
        private String orderNumber;
        private String clientName;
        private String clientMobile;
        private Order.EventType eventType;
        private LocalDate eventDate;
        private String location;
        private BigDecimal totalAmount;
        private BigDecimal pendingAmount;
        private Order.OrderStatus status;
    }
}
