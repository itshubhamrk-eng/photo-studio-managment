package com.studio.photomgmt.controller;

import com.studio.photomgmt.dto.AssetDto;
import com.studio.photomgmt.entity.Asset;
import com.studio.photomgmt.service.AssetService;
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
@RequestMapping("/assets")
@RequiredArgsConstructor
@Tag(name = "Assets", description = "Studio asset management")
public class AssetController {

    private final AssetService assetService;

    @GetMapping("/dashboard")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN','STUDIO_ADMIN','ADMIN','MANAGER')")
    @Operation(summary = "Get asset dashboard statistics")
    public ResponseEntity<ApiResponse<AssetDto.DashboardStats>> getDashboardStats() {
        return ResponseEntity.ok(ApiResponse.success(assetService.getDashboardStats()));
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN','STUDIO_ADMIN','ADMIN','MANAGER','PHOTOGRAPHER','VIDEOGRAPHER','EDITOR','ALBUM_DESIGNER','ACCOUNTANT','FREELANCER')")
    @Operation(summary = "List assets with optional filters")
    public ResponseEntity<ApiResponse<PageResponse<AssetDto.Response>>> getAll(
            @RequestParam(defaultValue = "0")  int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false)    String search,
            @RequestParam(required = false)    Asset.AssetCategory category,
            @RequestParam(required = false)    Asset.AssetStatus status) {
        return ResponseEntity.ok(ApiResponse.success(
            assetService.getAll(page, size, search, category, status)));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN','STUDIO_ADMIN','ADMIN','MANAGER','PHOTOGRAPHER','VIDEOGRAPHER','EDITOR','ALBUM_DESIGNER','ACCOUNTANT','FREELANCER')")
    @Operation(summary = "Get asset by ID")
    public ResponseEntity<ApiResponse<AssetDto.Response>> getById(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(assetService.getById(id)));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN','STUDIO_ADMIN','ADMIN','MANAGER')")
    @Operation(summary = "Add a new asset")
    public ResponseEntity<ApiResponse<AssetDto.Response>> create(
            @Valid @RequestBody AssetDto.CreateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(ApiResponse.success("Asset added successfully", assetService.create(request)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN','STUDIO_ADMIN','ADMIN','MANAGER')")
    @Operation(summary = "Update asset details")
    public ResponseEntity<ApiResponse<AssetDto.Response>> update(
            @PathVariable Long id,
            @RequestBody AssetDto.UpdateRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Asset updated", assetService.update(id, request)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN','STUDIO_ADMIN','ADMIN')")
    @Operation(summary = "Delete an asset")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable Long id) {
        assetService.delete(id);
        return ResponseEntity.ok(ApiResponse.success("Asset deleted", null));
    }
}
