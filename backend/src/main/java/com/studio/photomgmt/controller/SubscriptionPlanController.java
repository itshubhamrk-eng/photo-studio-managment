package com.studio.photomgmt.controller;

import com.studio.photomgmt.dto.SubscriptionDto;
import com.studio.photomgmt.service.SubscriptionPlanService;
import com.studio.photomgmt.util.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/subscription-plans")
@RequiredArgsConstructor
@Tag(name = "Subscription Plans", description = "Plan management — System Admin only")
public class SubscriptionPlanController {

    private final SubscriptionPlanService planService;

    @GetMapping
    @Operation(summary = "List all plans (System Admin) or active plans (Studio Admin)")
    public ResponseEntity<ApiResponse<List<SubscriptionDto.PlanResponse>>> listPlans(
            @RequestParam(defaultValue = "false") boolean activeOnly) {
        List<SubscriptionDto.PlanResponse> plans = activeOnly
            ? planService.getActivePlans()
            : planService.getAllPlans();
        return ResponseEntity.ok(ApiResponse.success(plans));
    }

    @GetMapping("/active")
    @Operation(summary = "List all active plans (public — for pricing page)")
    public ResponseEntity<ApiResponse<List<SubscriptionDto.PlanResponse>>> listActivePlans() {
        return ResponseEntity.ok(ApiResponse.success(planService.getActivePlans()));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get plan by ID")
    public ResponseEntity<ApiResponse<SubscriptionDto.PlanResponse>> getPlan(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(planService.getPlanById(id)));
    }

    @PostMapping
    @PreAuthorize("hasRole('SYSTEM_ADMIN')")
    @Operation(summary = "Create new subscription plan")
    public ResponseEntity<ApiResponse<SubscriptionDto.PlanResponse>> createPlan(
            @Valid @RequestBody SubscriptionDto.PlanRequest req) {
        return ResponseEntity.ok(ApiResponse.success("Plan created", planService.createPlan(req)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('SYSTEM_ADMIN')")
    @Operation(summary = "Update subscription plan")
    public ResponseEntity<ApiResponse<SubscriptionDto.PlanResponse>> updatePlan(
            @PathVariable Long id,
            @Valid @RequestBody SubscriptionDto.PlanRequest req) {
        return ResponseEntity.ok(ApiResponse.success("Plan updated", planService.updatePlan(id, req)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('SYSTEM_ADMIN')")
    @Operation(summary = "Delete subscription plan")
    public ResponseEntity<ApiResponse<Void>> deletePlan(@PathVariable Long id) {
        planService.deletePlan(id);
        return ResponseEntity.ok(ApiResponse.success("Plan deleted", null));
    }
}
