package com.studio.photomgmt.controller;

import com.studio.photomgmt.dto.DashboardDto;
import com.studio.photomgmt.entity.Studio;
import com.studio.photomgmt.repository.*;
import com.studio.photomgmt.service.DashboardService;
import com.studio.photomgmt.util.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;

@RestController
@RequestMapping("/system-admin")
@PreAuthorize("hasRole('SYSTEM_ADMIN')")
@RequiredArgsConstructor
@Tag(name = "System Admin", description = "Platform-level administration (SYSTEM_ADMIN only)")
public class SystemAdminController {

    private final DashboardService  dashboardService;
    private final StudioRepository  studioRepository;
    private final UserRepository    userRepository;
    private final OrderRepository   orderRepository;
    private final EmployeeRepository employeeRepository;
    private final StudioSubscriptionRepository studioSubscriptionRepository;

    /* ── Platform Dashboard ─────────────────────────────────── */

    @GetMapping("/dashboard")
    @Operation(summary = "Platform-wide analytics dashboard")
    public ResponseEntity<ApiResponse<PlatformStats>> getDashboard() {
        PlatformStats stats = new PlatformStats();

        stats.setTotalStudios(studioRepository.count());
        stats.setActiveStudios(studioRepository.countByStatus(Studio.StudioStatus.ACTIVE));
        stats.setSuspendedStudios(studioRepository.countByStatus(Studio.StudioStatus.SUSPENDED));
        stats.setInactiveStudios(studioRepository.countByStatus(Studio.StudioStatus.INACTIVE));
        stats.setTotalOrders(orderRepository.count());
        stats.setActiveOrders(orderRepository.countActiveOrders());
        stats.setTotalEmployees(employeeRepository.count());
        stats.setTotalUsers(userRepository.count());
        stats.setActiveUsers(userRepository.countByEnabledTrue());

        LocalDate now  = LocalDate.now();
        BigDecimal rev = studioSubscriptionRepository.sumRevenueByYearMonth(now.getYear(), now.getMonthValue());
        stats.setMonthlyRevenue(rev != null ? rev : BigDecimal.ZERO);

        stats.setTrialStudios(studioSubscriptionRepository.countByStatus(
            com.studio.photomgmt.entity.StudioSubscription.SubscriptionStatus.TRIAL));
        stats.setExpiringSubscriptions(
            studioSubscriptionRepository.countExpiringSoon(now, now.plusDays(30)));

        stats.setTotalStorageUsedGb(studioRepository.sumStorageUsedGb());
        Long storageLimit = studioRepository.sumStorageLimitGb();
        stats.setStorageLimitGb(storageLimit != null ? storageLimit : 0L);

        java.util.List<String> months = new java.util.ArrayList<>();
        java.util.List<Long> growthCounts = new java.util.ArrayList<>();
        for (int m = 1; m <= 12; m++) {
            months.add(java.time.Month.of(m).name().substring(0, 3));
            growthCounts.add(studioRepository.countCreatedInMonth(m, now.getYear()));
        }
        stats.setStudioGrowthMonths(months);
        stats.setStudioGrowthCounts(growthCounts);

        // The platform earns from subscriptions; what studios collect from their clients is not its revenue
        java.util.List<BigDecimal> subscriptionRevenue = new java.util.ArrayList<>();
        for (int m = 1; m <= 12; m++) {
            subscriptionRevenue.add(studioSubscriptionRepository.sumRevenueByYearMonth(now.getYear(), m));
        }
        stats.setRevenueMonths(months);
        stats.setRevenueTrend(subscriptionRevenue);

        return ResponseEntity.ok(ApiResponse.success(stats));
    }

    @GetMapping("/revenue-chart")
    @Operation(summary = "Platform-wide revenue/expense chart")
    public ResponseEntity<ApiResponse<DashboardDto.RevenueChart>> getRevenueChart(
            @RequestParam(defaultValue = "0") int year) {
        if (year == 0) year = LocalDate.now().getYear();
        return ResponseEntity.ok(ApiResponse.success(dashboardService.getRevenueChart(year)));
    }

    /* ── Studio stats by ID ─────────────────────────────────── */

    @GetMapping("/studios/{studioId}/stats")
    @Operation(summary = "Get dashboard stats for a specific studio")
    public ResponseEntity<ApiResponse<DashboardDto.Stats>> getStudioStats(
            @PathVariable Long studioId) {
        return ResponseEntity.ok(ApiResponse.success(dashboardService.getStudioStats(studioId)));
    }

    /* ── Inner DTO ──────────────────────────────────────────── */

    @Data
    public static class PlatformStats {
        private long totalStudios;
        private long activeStudios;
        private long suspendedStudios;
        private long inactiveStudios;
        private long trialStudios;
        private long totalOrders;
        private long activeOrders;
        private long totalEmployees;
        private long totalUsers;
        private long activeUsers;
        private long expiringSubscriptions;
        private BigDecimal monthlyRevenue;
        private BigDecimal totalStorageUsedGb;
        private long storageLimitGb;
        private java.util.List<String> studioGrowthMonths;
        private java.util.List<Long> studioGrowthCounts;
        private java.util.List<String> revenueMonths;
        private java.util.List<BigDecimal> revenueTrend;
    }
}
