package com.studio.photomgmt.controller;

import com.studio.photomgmt.dto.AlbumDto;
import com.studio.photomgmt.entity.Album;
import com.studio.photomgmt.service.AlbumService;
import com.studio.photomgmt.util.ApiResponse;
import com.studio.photomgmt.util.PageResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/albums")
@RequiredArgsConstructor
@Tag(name = "Albums", description = "Album design and printing lifecycle")
public class AlbumController {

    private final AlbumService albumService;

    @GetMapping
    @Operation(summary = "Get all albums with pagination and status filter")
    public ResponseEntity<ApiResponse<PageResponse<AlbumDto.Response>>> getAll(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) Album.AlbumStatus status) {
        return ResponseEntity.ok(ApiResponse.success(albumService.getAll(page, size, status)));
    }

    @GetMapping("/stats")
    @Operation(summary = "Get album counts grouped by pipeline stage")
    public ResponseEntity<ApiResponse<AlbumDto.StatsResponse>> getStats() {
        return ResponseEntity.ok(ApiResponse.success(albumService.getStats()));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get album by ID")
    public ResponseEntity<ApiResponse<AlbumDto.Response>> getById(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(albumService.getById(id)));
    }

    @GetMapping("/order/{orderId}")
    @Operation(summary = "Get album by order ID")
    public ResponseEntity<ApiResponse<AlbumDto.Response>> getByOrderId(@PathVariable Long orderId) {
        return ResponseEntity.ok(ApiResponse.success(albumService.getByOrderId(orderId)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN', 'STUDIO_ADMIN', 'ADMIN', 'MANAGER', 'ALBUM_DESIGNER')")
    @Operation(summary = "Update album design/printing details")
    public ResponseEntity<ApiResponse<AlbumDto.Response>> update(
            @PathVariable Long id,
            @Valid @RequestBody AlbumDto.UpdateRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Album updated", albumService.update(id, request)));
    }
}
