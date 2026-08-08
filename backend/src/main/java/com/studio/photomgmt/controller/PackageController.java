package com.studio.photomgmt.controller;

import com.studio.photomgmt.dto.PackageDto;
import com.studio.photomgmt.service.PackageService;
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

import java.util.List;

@RestController
@RequestMapping("/packages")
@RequiredArgsConstructor
@Tag(name = "Packages", description = "Studio-level photography package management")
public class PackageController {

    private final PackageService packageService;

    @GetMapping
    @Operation(summary = "Get all packages with pagination and search")
    public ResponseEntity<ApiResponse<PageResponse<PackageDto.Response>>> getAll(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "sortOrder") String sort,
            @RequestParam(required = false) String search) {
        return ResponseEntity.ok(ApiResponse.success(packageService.getAll(page, size, sort, search)));
    }

    @GetMapping("/active")
    @Operation(summary = "Get active packages for pickers (e.g. order form)")
    public ResponseEntity<ApiResponse<List<PackageDto.Response>>> getActive() {
        return ResponseEntity.ok(ApiResponse.success(packageService.getActive()));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get package by ID")
    public ResponseEntity<ApiResponse<PackageDto.Response>> getById(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(packageService.getById(id)));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN', 'STUDIO_ADMIN', 'ADMIN', 'MANAGER')")
    @Operation(summary = "Create new package")
    public ResponseEntity<ApiResponse<PackageDto.Response>> create(
            @Valid @RequestBody PackageDto.CreateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(ApiResponse.success("Package created", packageService.create(request)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN', 'STUDIO_ADMIN', 'ADMIN', 'MANAGER')")
    @Operation(summary = "Update package")
    public ResponseEntity<ApiResponse<PackageDto.Response>> update(
            @PathVariable Long id,
            @Valid @RequestBody PackageDto.UpdateRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Package updated", packageService.update(id, request)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'STUDIO_ADMIN', 'SYSTEM_ADMIN')")
    @Operation(summary = "Delete package")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable Long id) {
        packageService.delete(id);
        return ResponseEntity.ok(ApiResponse.success("Package deleted", null));
    }
}
