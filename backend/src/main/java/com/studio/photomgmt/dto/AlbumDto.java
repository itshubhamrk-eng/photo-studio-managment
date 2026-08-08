package com.studio.photomgmt.dto;

import com.studio.photomgmt.entity.Album;
import com.studio.photomgmt.entity.Order;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

public class AlbumDto {

    @Data
    public static class UpdateRequest {
        private String albumSize;
        private Integer totalSheets;
        private Integer totalPhotos;
        private BigDecimal printingCost;
        private String vendorName;
        private String vendorContact;
        private Album.AlbumStatus status;
        private LocalDate sentForPrintingDate;
        private LocalDate expectedDeliveryDate;
        private LocalDate actualDeliveryDate;
        private String trackingNumber;
        private String notes;
        private String albumType;
    }

    @Data
    public static class Response {
        private Long id;
        private Long orderId;
        private String orderNumber;
        private String clientName;
        private Order.EventType eventType;
        private LocalDate eventDate;
        private String albumSize;
        private Integer totalSheets;
        private Integer totalPhotos;
        private BigDecimal printingCost;
        private String vendorName;
        private String vendorContact;
        private Album.AlbumStatus status;
        private LocalDate sentForPrintingDate;
        private LocalDate expectedDeliveryDate;
        private LocalDate actualDeliveryDate;
        private String trackingNumber;
        private String notes;
        private String albumType;
        private LocalDateTime createdAt;
    }

    @Data
    public static class StatsResponse {
        private long designing;
        private long sentForPrinting;
        private long readyToDeliver;
        private long delivered;
    }
}
