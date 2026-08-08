package com.studio.photomgmt.controller;

import com.studio.photomgmt.dto.PhotoDto;
import com.studio.photomgmt.entity.Photo;
import com.studio.photomgmt.service.PhotoService;
import com.studio.photomgmt.util.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/photos")
@RequiredArgsConstructor
@Tag(name = "Photos", description = "Photo upload and management")
public class PhotoController {

    private final PhotoService photoService;

    @PostMapping("/upload/{orderId}")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN', 'STUDIO_ADMIN', 'ADMIN', 'PHOTOGRAPHER', 'VIDEOGRAPHER', 'EDITOR')")
    @Operation(summary = "Upload photos for an order")
    public ResponseEntity<ApiResponse<PhotoDto.UploadResponse>> upload(
            @PathVariable Long orderId,
            @RequestParam Photo.PhotoType type,
            @RequestParam("files") List<MultipartFile> files) {
        return ResponseEntity.ok(ApiResponse.success(
            photoService.uploadPhotos(orderId, type, files)));
    }

    @GetMapping("/order/{orderId}")
    @Operation(summary = "Get photos for an order")
    public ResponseEntity<ApiResponse<List<PhotoDto.Response>>> getPhotos(
            @PathVariable Long orderId,
            @RequestParam(required = false) Photo.PhotoType type) {
        return ResponseEntity.ok(ApiResponse.success(photoService.getPhotos(orderId, type)));
    }

    @GetMapping("/order/{orderId}/stats")
    @Operation(summary = "Get photo gallery stats for an order")
    public ResponseEntity<ApiResponse<PhotoDto.GalleryStats>> getStats(@PathVariable Long orderId) {
        return ResponseEntity.ok(ApiResponse.success(photoService.getStats(orderId)));
    }

    @PatchMapping("/order/{orderId}/select")
    @Operation(summary = "Client selects favorite photos")
    public ResponseEntity<ApiResponse<Void>> select(
            @PathVariable Long orderId,
            @RequestBody PhotoDto.SelectionRequest request) {
        photoService.updateClientSelection(orderId, request);
        return ResponseEntity.ok(ApiResponse.success("Selection saved", null));
    }

    @PatchMapping("/order/{orderId}/comment")
    @Operation(summary = "Add comment to a photo")
    public ResponseEntity<ApiResponse<Void>> addComment(
            @PathVariable Long orderId,
            @RequestBody PhotoDto.CommentRequest request) {
        photoService.addComment(orderId, request);
        return ResponseEntity.ok(ApiResponse.success("Comment saved", null));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN', 'STUDIO_ADMIN', 'ADMIN', 'PHOTOGRAPHER')")
    @Operation(summary = "Delete a photo")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable Long id) {
        photoService.delete(id);
        return ResponseEntity.ok(ApiResponse.success("Photo deleted", null));
    }
}
