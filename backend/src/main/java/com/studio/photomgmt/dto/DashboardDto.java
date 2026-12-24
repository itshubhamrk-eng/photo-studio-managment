package com.studio.photomgmt.dto;

import lombok.Data;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

public class DashboardDto {

    @Data
    public static class Stats {
        private long totalClients;
        private long totalOrders;
        private long activeOrders;
        private BigDecimal monthlyRevenue;
        private BigDecimal monthlyExpenses;
        private BigDecimal monthlyProfit;
        private BigDecimal pendingPayments;
        private long upcomingEvents;
        private long pendingDeliveries;
        private long activeEditing;
        private long selectionPending;
        private long confirmedBookings;
        private long shootCompleted;
        private long albumDesigning;
        private long printing;
        private long delivered;
        private long todayShoots;
        private long albumsInProgress;
        private long photographers;
        private long videographers;
        private long editors;
        private long albumDesigners;
        private long freelancers;
    }

    @Data
    public static class RevenueChart {
        private List<String> months;
        private List<BigDecimal> revenue;
        private List<BigDecimal> expenses;
        private List<BigDecimal> profit;
    }

    @Data
    public static class BookingTrend {
        private String month;
        private Map<String, Long> byEventType;
        private long total;
    }

    @Data
    public static class UpcomingEvent {
        private Long orderId;
        private String orderNumber;
        private String clientName;
        private String eventType;
        private String eventDate;
        private String location;
        private String status;
    }
}
