package com.studio.photomgmt.controller;

import org.springframework.security.access.prepost.PreAuthorize;
import com.studio.photomgmt.dto.DashboardDto;
import com.studio.photomgmt.service.DashboardService;
import com.studio.photomgmt.util.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/dashboard")
@RequiredArgsConstructor
@Tag(name = "Dashboard", description = "Dashboard analytics and stats")
public class DashboardController {

    private final DashboardService dashboardService;

    @GetMapping("/stats")
    @Operation(summary = "Get dashboard stats")
    public ResponseEntity<ApiResponse<DashboardDto.Stats>> getStats() {
        return ResponseEntity.ok(ApiResponse.success(dashboardService.getStats()));
    }

    @GetMapping("/revenue-chart")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN', 'STUDIO_ADMIN', 'ADMIN', 'MANAGER', 'ACCOUNTANT')")
    @Operation(summary = "Get revenue vs expense chart data")
    public ResponseEntity<ApiResponse<DashboardDto.RevenueChart>> getRevenueChart(
            @RequestParam(defaultValue = "#{T(java.time.LocalDate).now().getYear()}") int year) {
        return ResponseEntity.ok(ApiResponse.success(
            dashboardService.getRevenueChart(LocalDate.now().getYear())));
    }

    @GetMapping("/upcoming-events")
    @Operation(summary = "Get upcoming events")
    public ResponseEntity<ApiResponse<List<DashboardDto.UpcomingEvent>>> getUpcomingEvents(
            @RequestParam(defaultValue = "30") int days) {
        return ResponseEntity.ok(ApiResponse.success(dashboardService.getUpcomingEvents(days)));
    }
}
