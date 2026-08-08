package com.studio.photomgmt.controller;

import com.studio.photomgmt.dto.SubscriptionDto;
import com.studio.photomgmt.service.StudioSubscriptionService;
import com.studio.photomgmt.util.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import com.studio.photomgmt.repository.UserRepository;
import lombok.extern.slf4j.Slf4j;

import java.util.List;

@RestController
@RequestMapping("/subscriptions")
@RequiredArgsConstructor
@Slf4j
@Tag(name = "Studio Subscriptions", description = "Subscription management for studios and system admin")
public class StudioSubscriptionController {

    private final StudioSubscriptionService subscriptionService;
    private final UserRepository userRepository;

    // ─── Studio Admin endpoints ───────────────────────────────────────────────

    @GetMapping("/status")
    @PreAuthorize("hasAnyRole('STUDIO_ADMIN','ADMIN')")
    @Operation(summary = "Get current subscription status for the logged-in studio")
    public ResponseEntity<ApiResponse<SubscriptionDto.SubscriptionStatusInfo>> getStatus(
            @AuthenticationPrincipal UserDetails userDetails) {
        Long studioId = resolveStudioId(userDetails.getUsername());
        return ResponseEntity.ok(ApiResponse.success(subscriptionService.getStatusInfo(studioId)));
    }

    @GetMapping("/usage")
    @PreAuthorize("hasAnyRole('STUDIO_ADMIN','ADMIN','MANAGER')")
    @Operation(summary = "Get usage stats (employees, orders, storage) for the logged-in studio")
    public ResponseEntity<ApiResponse<SubscriptionDto.UsageInfo>> getUsage(
            @AuthenticationPrincipal UserDetails userDetails) {
        Long studioId = resolveStudioId(userDetails.getUsername());
        return ResponseEntity.ok(ApiResponse.success(subscriptionService.getUsage(studioId)));
    }

    @GetMapping("/history")
    @PreAuthorize("hasAnyRole('STUDIO_ADMIN','ADMIN')")
    @Operation(summary = "Get billing history for the logged-in studio")
    public ResponseEntity<ApiResponse<List<SubscriptionDto.SubscriptionResponse>>> getBillingHistory(
            @AuthenticationPrincipal UserDetails userDetails) {
        Long studioId = resolveStudioId(userDetails.getUsername());
        return ResponseEntity.ok(ApiResponse.success(subscriptionService.getBillingHistory(studioId)));
    }

    @PostMapping("/select")
    @PreAuthorize("hasAnyRole('STUDIO_ADMIN','ADMIN')")
    @Operation(summary = "Self-service plan selection / renewal for the logged-in studio")
    public ResponseEntity<ApiResponse<SubscriptionDto.SubscriptionResponse>> selectPlan(
            @Valid @RequestBody SubscriptionDto.SelfActivateRequest req,
            @AuthenticationPrincipal UserDetails userDetails) {
        Long studioId = resolveStudioId(userDetails.getUsername());
        return ResponseEntity.ok(ApiResponse.success("Plan activated successfully",
            subscriptionService.selfActivate(studioId, req)));
    }

    // ─── System Admin endpoints ───────────────────────────────────────────────

    @GetMapping("/admin/stats")
    @PreAuthorize("hasRole('SYSTEM_ADMIN')")
    @Operation(summary = "Get subscription dashboard stats (System Admin)")
    public ResponseEntity<ApiResponse<SubscriptionDto.AdminDashboardStats>> getAdminStats() {
        return ResponseEntity.ok(ApiResponse.success(subscriptionService.getAdminStats()));
    }

    @GetMapping("/admin/all")
    @PreAuthorize("hasRole('SYSTEM_ADMIN')")
    @Operation(summary = "List all active studio subscriptions (System Admin)")
    public ResponseEntity<ApiResponse<List<SubscriptionDto.SubscriptionResponse>>> getAllSubscriptions() {
        return ResponseEntity.ok(ApiResponse.success(subscriptionService.getAllActiveSubscriptions()));
    }

    @PostMapping("/admin/assign")
    @PreAuthorize("hasRole('SYSTEM_ADMIN')")
    @Operation(summary = "Assign a plan to a studio (System Admin)")
    public ResponseEntity<ApiResponse<SubscriptionDto.SubscriptionResponse>> assignPlan(
            @Valid @RequestBody SubscriptionDto.AssignPlanRequest req) {
        return ResponseEntity.ok(ApiResponse.success("Plan assigned successfully",
            subscriptionService.assignPlan(req)));
    }

    @PutMapping("/admin/{subscriptionId}/extend")
    @PreAuthorize("hasRole('SYSTEM_ADMIN')")
    @Operation(summary = "Extend subscription expiry (System Admin)")
    public ResponseEntity<ApiResponse<SubscriptionDto.SubscriptionResponse>> extendSubscription(
            @PathVariable Long subscriptionId,
            @Valid @RequestBody SubscriptionDto.ExtendRequest req) {
        return ResponseEntity.ok(ApiResponse.success("Subscription extended",
            subscriptionService.extendSubscription(subscriptionId, req)));
    }

    @PutMapping("/admin/{subscriptionId}/suspend")
    @PreAuthorize("hasRole('SYSTEM_ADMIN')")
    @Operation(summary = "Suspend a studio subscription (System Admin)")
    public ResponseEntity<ApiResponse<SubscriptionDto.SubscriptionResponse>> suspendSubscription(
            @PathVariable Long subscriptionId,
            @RequestParam(required = false) String reason) {
        return ResponseEntity.ok(ApiResponse.success("Subscription suspended",
            subscriptionService.suspendSubscription(subscriptionId, reason)));
    }

    @PutMapping("/admin/{subscriptionId}/reactivate")
    @PreAuthorize("hasRole('SYSTEM_ADMIN')")
    @Operation(summary = "Reactivate a suspended subscription (System Admin)")
    public ResponseEntity<ApiResponse<SubscriptionDto.SubscriptionResponse>> reactivateSubscription(
            @PathVariable Long subscriptionId) {
        return ResponseEntity.ok(ApiResponse.success("Subscription reactivated",
            subscriptionService.reactivateSubscription(subscriptionId)));
    }

    @GetMapping("/studio/{studioId}/status")
    @PreAuthorize("hasRole('SYSTEM_ADMIN')")
    @Operation(summary = "Get subscription status for any studio (System Admin)")
    public ResponseEntity<ApiResponse<SubscriptionDto.SubscriptionStatusInfo>> getStatusForStudio(
            @PathVariable Long studioId) {
        return ResponseEntity.ok(ApiResponse.success(subscriptionService.getStatusInfo(studioId)));
    }

    @GetMapping("/studio/{studioId}/history")
    @PreAuthorize("hasRole('SYSTEM_ADMIN')")
    @Operation(summary = "Get billing history for any studio (System Admin)")
    public ResponseEntity<ApiResponse<List<SubscriptionDto.SubscriptionResponse>>> getHistoryForStudio(
            @PathVariable Long studioId) {
        return ResponseEntity.ok(ApiResponse.success(subscriptionService.getBillingHistory(studioId)));
    }

    // ─── Helpers ──────────────────────────────────────────────────────────────

    private Long resolveStudioId(String username) {
        return userRepository.findByUsername(username)
            .filter(u -> u.getStudio() != null)
            .map(u -> u.getStudio().getId())
            .orElseThrow(() -> new com.studio.photomgmt.exception.BusinessException(
                "No studio associated with user: " + username));
    }
}
