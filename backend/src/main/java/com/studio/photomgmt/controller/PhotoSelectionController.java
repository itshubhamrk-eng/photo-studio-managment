package com.studio.photomgmt.controller;

import com.studio.photomgmt.dto.PhotoSelectionDto;
import com.studio.photomgmt.service.PhotoSelectionService;
import com.studio.photomgmt.util.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** Studio-side management of client photo selection for an order. */
@RestController
@RequestMapping("/photo-selection/order/{orderId}")
@RequiredArgsConstructor
@Tag(name = "Photo Selection", description = "Share a code-protected gallery so clients pick their favourite photos")
public class PhotoSelectionController {

    private static final String MANAGE_ROLES =
        "hasAnyRole('SYSTEM_ADMIN', 'STUDIO_ADMIN', 'ADMIN', 'MANAGER', 'PHOTOGRAPHER', 'VIDEOGRAPHER', 'EDITOR')";

    private final PhotoSelectionService selectionService;

    @GetMapping
    @Operation(summary = "Selection session for an order (data is null when not set up yet)")
    public ResponseEntity<ApiResponse<PhotoSelectionDto.SessionResponse>> get(@PathVariable Long orderId) {
        return ResponseEntity.ok(ApiResponse.success(selectionService.getForOrder(orderId)));
    }

    @PostMapping
    @PreAuthorize(MANAGE_ROLES)
    @Operation(summary = "Set up client selection (generates link key + 6-digit code); idempotent")
    public ResponseEntity<ApiResponse<PhotoSelectionDto.SessionResponse>> create(
            @PathVariable Long orderId,
            @Valid @RequestBody(required = false) PhotoSelectionDto.SettingsRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Client selection ready", selectionService.create(orderId, request)));
    }

    @PutMapping
    @PreAuthorize(MANAGE_ROLES)
    @Operation(summary = "Update selection limit / open-closed state")
    public ResponseEntity<ApiResponse<PhotoSelectionDto.SessionResponse>> update(
            @PathVariable Long orderId,
            @Valid @RequestBody PhotoSelectionDto.SettingsRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Settings saved", selectionService.updateSettings(orderId, request)));
    }

    @PostMapping("/regenerate-pin")
    @PreAuthorize(MANAGE_ROLES)
    @Operation(summary = "Issue a new access code (signs out anyone using the old one)")
    public ResponseEntity<ApiResponse<PhotoSelectionDto.SessionResponse>> regeneratePin(@PathVariable Long orderId) {
        return ResponseEntity.ok(ApiResponse.success("New access code generated", selectionService.regeneratePin(orderId)));
    }

    @PostMapping("/unlock")
    @PreAuthorize(MANAGE_ROLES)
    @Operation(summary = "Re-open a submitted selection so the client can change it")
    public ResponseEntity<ApiResponse<PhotoSelectionDto.SessionResponse>> unlock(@PathVariable Long orderId) {
        return ResponseEntity.ok(ApiResponse.success("Selection unlocked", selectionService.unlock(orderId)));
    }

    @GetMapping("/selected")
    @Operation(summary = "Photos the client selected, in the order they picked them")
    public ResponseEntity<ApiResponse<List<PhotoSelectionDto.SelectedPhoto>>> selected(@PathVariable Long orderId) {
        return ResponseEntity.ok(ApiResponse.success(selectionService.getSelected(orderId)));
    }

    @PostMapping("/download-link")
    @PreAuthorize(MANAGE_ROLES)
    @Operation(summary = "Short-lived URL that streams the selected photos as a ZIP")
    public ResponseEntity<ApiResponse<PhotoSelectionDto.DownloadLink>> downloadLink(@PathVariable Long orderId) {
        return ResponseEntity.ok(ApiResponse.success(selectionService.createDownloadLink(orderId)));
    }
}
