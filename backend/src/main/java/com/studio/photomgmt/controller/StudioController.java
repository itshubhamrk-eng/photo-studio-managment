package com.studio.photomgmt.controller;

import com.studio.photomgmt.dto.StudioDto;
import com.studio.photomgmt.service.StudioService;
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
@RequestMapping("/studios")
@RequiredArgsConstructor
@Tag(name = "Studios", description = "Multi-tenant studio management (System Admin)")
public class StudioController {

    private final StudioService studioService;

    @GetMapping
    @PreAuthorize("hasRole('SYSTEM_ADMIN')")
    @Operation(summary = "List all studios")
    public ResponseEntity<ApiResponse<PageResponse<StudioDto.Summary>>> getAll(
            @RequestParam(defaultValue = "0")  int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false)    String search) {
        return ResponseEntity.ok(ApiResponse.success(studioService.getAll(page, size, search)));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN','STUDIO_ADMIN','ADMIN')")
    @Operation(summary = "Get studio by ID")
    public ResponseEntity<ApiResponse<StudioDto.Response>> getById(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(studioService.getById(id)));
    }

    @PostMapping
    @PreAuthorize("hasRole('SYSTEM_ADMIN')")
    @Operation(summary = "Create a new studio + auto-create its admin account")
    public ResponseEntity<ApiResponse<StudioDto.Response>> create(
            @Valid @RequestBody StudioDto.CreateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(ApiResponse.success("Studio created successfully", studioService.create(request)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN','STUDIO_ADMIN','ADMIN')")
    @Operation(summary = "Update studio details")
    public ResponseEntity<ApiResponse<StudioDto.Response>> update(
            @PathVariable Long id,
            @RequestBody StudioDto.UpdateRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Studio updated", studioService.update(id, request)));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasRole('SYSTEM_ADMIN')")
    @Operation(summary = "Activate or suspend a studio")
    public ResponseEntity<ApiResponse<StudioDto.Response>> updateStatus(
            @PathVariable Long id,
            @Valid @RequestBody StudioDto.StatusUpdate request) {
        return ResponseEntity.ok(ApiResponse.success("Studio status updated", studioService.updateStatus(id, request)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('SYSTEM_ADMIN')")
    @Operation(summary = "Delete a studio")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable Long id) {
        studioService.delete(id);
        return ResponseEntity.ok(ApiResponse.success("Studio deleted", null));
    }
}
