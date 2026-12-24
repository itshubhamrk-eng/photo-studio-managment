package com.studio.photomgmt.controller;

import com.studio.photomgmt.dto.WorkflowDto;
import com.studio.photomgmt.service.WorkflowService;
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
@RequestMapping("/workflow")
@RequiredArgsConstructor
@Tag(name = "Workflow", description = "Photo workflow pipeline management")
public class WorkflowController {

    private static final String STAFF = "isAuthenticated() and !hasRole('CLIENT')";
    private static final String WORKERS = "hasAnyRole('SYSTEM_ADMIN', 'STUDIO_ADMIN', 'ADMIN', 'MANAGER', "
        + "'PHOTOGRAPHER', 'VIDEOGRAPHER', 'EDITOR', 'ALBUM_DESIGNER', 'FREELANCER')";
    private static final String MANAGERS = "hasAnyRole('SYSTEM_ADMIN', 'STUDIO_ADMIN', 'ADMIN', 'MANAGER')";

    private final WorkflowService workflowService;

    @GetMapping("/tasks")
    @PreAuthorize(STAFF)
    @Operation(summary = "Open work: the whole studio for managers, otherwise only the caller's own")
    public ResponseEntity<ApiResponse<WorkflowDto.TaskList>> tasks(@RequestParam(defaultValue = "false") boolean mine) {
        return ResponseEntity.ok(ApiResponse.success(workflowService.getTasks(mine)));
    }

    @GetMapping("/team")
    @PreAuthorize(MANAGERS)
    @Operation(summary = "Staff who can be given a task")
    public ResponseEntity<ApiResponse<List<WorkflowDto.TeamMember>>> team() {
        return ResponseEntity.ok(ApiResponse.success(workflowService.getTeam()));
    }

    @GetMapping("/order/{orderId}")
    @Operation(summary = "Get workflow status for an order")
    public ResponseEntity<ApiResponse<WorkflowDto.Response>> getByOrder(@PathVariable Long orderId) {
        return ResponseEntity.ok(ApiResponse.success(workflowService.getByOrder(orderId)));
    }

    @PatchMapping("/order/{orderId}/advance")
    @PreAuthorize(WORKERS)
    @Operation(summary = "Advance workflow to next stage")
    public ResponseEntity<ApiResponse<WorkflowDto.Response>> advance(
            @PathVariable Long orderId,
            @Valid @RequestBody WorkflowDto.UpdateStageRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Workflow advanced",
            workflowService.advanceStage(orderId, request)));
    }

    @PatchMapping("/order/{orderId}/move-back")
    @PreAuthorize(MANAGERS)
    @Operation(summary = "Return to an earlier stage, with a reason")
    public ResponseEntity<ApiResponse<WorkflowDto.Response>> moveBack(
            @PathVariable Long orderId,
            @Valid @RequestBody WorkflowDto.UpdateStageRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Workflow moved back",
            workflowService.moveBack(orderId, request)));
    }

    @PostMapping("/order/{orderId}/confirm")
    @PreAuthorize(MANAGERS)
    @Operation(summary = "Turn an enquiry into a confirmed booking")
    public ResponseEntity<ApiResponse<WorkflowDto.Response>> confirm(
            @PathVariable Long orderId,
            @RequestBody WorkflowDto.ConfirmRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Booking confirmed",
            workflowService.confirmBooking(orderId, request)));
    }

    @PostMapping("/order/{orderId}/backup")
    @PreAuthorize(WORKERS)
    @Operation(summary = "Confirm that two copies of the photos exist")
    public ResponseEntity<ApiResponse<WorkflowDto.Response>> confirmBackup(@PathVariable Long orderId) {
        return ResponseEntity.ok(ApiResponse.success("Backup confirmed", workflowService.confirmBackup(orderId)));
    }

    @PatchMapping("/order/{orderId}/plan")
    @PreAuthorize(MANAGERS)
    @Operation(summary = "Set who does the next task, when it is due, and whether there is an album")
    public ResponseEntity<ApiResponse<WorkflowDto.Response>> plan(
            @PathVariable Long orderId,
            @RequestBody WorkflowDto.PlanRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Plan updated", workflowService.updatePlan(orderId, request)));
    }
}
