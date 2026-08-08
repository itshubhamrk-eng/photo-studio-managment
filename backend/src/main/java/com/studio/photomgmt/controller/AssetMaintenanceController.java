package com.studio.photomgmt.controller;

import com.studio.photomgmt.dto.AssetMaintenanceDto;
import com.studio.photomgmt.service.AssetMaintenanceService;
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
@RequestMapping("/asset-maintenance")
@RequiredArgsConstructor
@Tag(name = "Asset Maintenance", description = "Track asset servicing and repairs")
public class AssetMaintenanceController {

    private final AssetMaintenanceService maintenanceService;

    @GetMapping
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN','STUDIO_ADMIN','ADMIN','MANAGER')")
    @Operation(summary = "List all maintenance records for the studio")
    public ResponseEntity<ApiResponse<PageResponse<AssetMaintenanceDto.Response>>> getAll(
            @RequestParam(defaultValue = "0")  int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(ApiResponse.success(
            maintenanceService.getAllByStudio(page, size)));
    }

    @GetMapping("/asset/{assetId}")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN','STUDIO_ADMIN','ADMIN','MANAGER')")
    @Operation(summary = "List maintenance history for a specific asset")
    public ResponseEntity<ApiResponse<PageResponse<AssetMaintenanceDto.Response>>> getByAsset(
            @PathVariable Long assetId,
            @RequestParam(defaultValue = "0")  int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(ApiResponse.success(
            maintenanceService.getByAsset(assetId, page, size)));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN','STUDIO_ADMIN','ADMIN','MANAGER')")
    @Operation(summary = "Log a maintenance record for an asset")
    public ResponseEntity<ApiResponse<AssetMaintenanceDto.Response>> create(
            @Valid @RequestBody AssetMaintenanceDto.CreateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(ApiResponse.success("Maintenance record added",
                maintenanceService.create(request)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN','STUDIO_ADMIN','ADMIN','MANAGER')")
    @Operation(summary = "Update a maintenance record")
    public ResponseEntity<ApiResponse<AssetMaintenanceDto.Response>> update(
            @PathVariable Long id,
            @RequestBody AssetMaintenanceDto.UpdateRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Maintenance record updated",
            maintenanceService.update(id, request)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN','STUDIO_ADMIN','ADMIN')")
    @Operation(summary = "Delete a maintenance record")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable Long id) {
        maintenanceService.delete(id);
        return ResponseEntity.ok(ApiResponse.success("Maintenance record deleted", null));
    }
}
