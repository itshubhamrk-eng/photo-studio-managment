package com.studio.photomgmt.controller;

import com.studio.photomgmt.dto.WorkflowDto;
import com.studio.photomgmt.service.WorkflowService;
import com.studio.photomgmt.util.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/workflow")
@RequiredArgsConstructor
@Tag(name = "Workflow", description = "Photo workflow pipeline management")
public class WorkflowController {

    private final WorkflowService workflowService;

    @GetMapping("/order/{orderId}")
    @Operation(summary = "Get workflow status for an order")
    public ResponseEntity<ApiResponse<WorkflowDto.Response>> getByOrder(@PathVariable Long orderId) {
        return ResponseEntity.ok(ApiResponse.success(workflowService.getByOrder(orderId)));
    }

    @PatchMapping("/order/{orderId}/advance")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN', 'STUDIO_ADMIN', 'ADMIN', 'PHOTOGRAPHER', 'VIDEOGRAPHER', 'EDITOR')")
    @Operation(summary = "Advance workflow to next stage")
    public ResponseEntity<ApiResponse<WorkflowDto.Response>> advance(
            @PathVariable Long orderId,
            @RequestBody WorkflowDto.UpdateStageRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Workflow advanced",
            workflowService.advanceStage(orderId, request)));
    }
}
