package com.studio.photomgmt.controller;

import com.studio.photomgmt.dto.AssetAssignmentDto;
import com.studio.photomgmt.service.AssetAssignmentService;
import com.studio.photomgmt.util.ApiResponse;
import com.studio.photomgmt.util.PageResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/asset-assignments")
@RequiredArgsConstructor
@Tag(name = "Asset Assignments", description = "Assign and return studio assets")
public class AssetAssignmentController {

    private final AssetAssignmentService assignmentService;

    @GetMapping
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN','STUDIO_ADMIN','ADMIN','MANAGER')")
    @Operation(summary = "List all asset assignments for the studio")
    public ResponseEntity<ApiResponse<PageResponse<AssetAssignmentDto.Response>>> getAll(
            @RequestParam(defaultValue = "0")  int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(ApiResponse.success(
            assignmentService.getAllByStudio(page, size)));
    }

    @GetMapping("/asset/{assetId}")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN','STUDIO_ADMIN','ADMIN','MANAGER')")
    @Operation(summary = "List assignment history for a specific asset")
    public ResponseEntity<ApiResponse<PageResponse<AssetAssignmentDto.Response>>> getByAsset(
            @PathVariable Long assetId,
            @RequestParam(defaultValue = "0")  int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(ApiResponse.success(
            assignmentService.getByAsset(assetId, page, size)));
    }

    @GetMapping("/employee/{employeeId}")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN','STUDIO_ADMIN','ADMIN','MANAGER')")
    @Operation(summary = "List assignment history for a specific employee")
    public ResponseEntity<ApiResponse<PageResponse<AssetAssignmentDto.Response>>> getByEmployee(
            @PathVariable Long employeeId,
            @RequestParam(defaultValue = "0")  int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(ApiResponse.success(
            assignmentService.getByEmployee(employeeId, page, size)));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN','STUDIO_ADMIN','ADMIN','MANAGER')")
    @Operation(summary = "Assign an asset to an employee")
    public ResponseEntity<ApiResponse<AssetAssignmentDto.Response>> assign(
            @Valid @RequestBody AssetAssignmentDto.AssignRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(ApiResponse.success("Asset assigned successfully",
                assignmentService.assign(request)));
    }

    @PatchMapping("/{id}/return")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN','STUDIO_ADMIN','ADMIN','MANAGER')")
    @Operation(summary = "Mark an assigned asset as returned")
    public ResponseEntity<ApiResponse<AssetAssignmentDto.Response>> returnAsset(
            @PathVariable Long id,
            @Valid @RequestBody AssetAssignmentDto.ReturnRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Asset returned successfully",
            assignmentService.returnAsset(id, request)));
    }
}
