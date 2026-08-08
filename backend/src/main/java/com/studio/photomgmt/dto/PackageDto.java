package com.studio.photomgmt.dto;

import com.studio.photomgmt.entity.Order;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public class PackageDto {

    @Data
    public static class CreateRequest {
        @NotBlank
        private String name;

        private Order.EventType eventType;

        private String description;
        private String deliverables;
        private String durationLabel;

        @NotNull
        @DecimalMin(value = "0.0", inclusive = true)
        private BigDecimal price;

        private BigDecimal advanceAmount;
        private Boolean active;
        private Integer sortOrder;
    }

    @Data
    public static class UpdateRequest {
        private String name;
        private Order.EventType eventType;
        private String description;
        private String deliverables;
        private String durationLabel;
        private BigDecimal price;
        private BigDecimal advanceAmount;
        private Boolean active;
        private Integer sortOrder;
    }

    @Data
    public static class Response {
        private Long id;
        private String name;
        private Order.EventType eventType;
        private String description;
        private String deliverables;
        private String durationLabel;
        private BigDecimal price;
        private BigDecimal advanceAmount;
        private Boolean active;
        private Integer sortOrder;
        private LocalDateTime createdAt;
    }
}
