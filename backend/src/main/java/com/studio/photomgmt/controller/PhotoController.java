package com.studio.photomgmt.controller;

import com.studio.photomgmt.dto.DriveDto;
import com.studio.photomgmt.dto.PhotoDto;
import com.studio.photomgmt.entity.Photo;
import com.studio.photomgmt.service.GoogleDriveService;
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
    private final GoogleDriveService googleDriveService;

    @PostMapping("/upload/{orderId}")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN', 'STUDIO_ADMIN', 'ADMIN', 'PHOTOGRAPHER', 'VIDEOGRAPHER', 'EDITOR')")
    @Operation(summary = "Upload photos for an order")
    public ResponseEntity<ApiResponse<PhotoDto.UploadResponse>> upload(
            @PathVariable Long orderId,
            @RequestParam Photo.PhotoType type,
            @RequestParam("files") List<MultipartFile> files,
            @RequestParam(required = false) String folder) {
        return ResponseEntity.ok(ApiResponse.success(
            photoService.uploadPhotos(orderId, type, files, folder)));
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

    @GetMapping("/order/{orderId}/suggested-removals")
    @Operation(summary = "AI-flagged photos (blurry or lesser duplicate in a burst) suggested for removal")
    public ResponseEntity<ApiResponse<List<PhotoDto.Response>>> getSuggestedRemovals(@PathVariable Long orderId) {
        return ResponseEntity.ok(ApiResponse.success(photoService.getSuggestedRemovals(orderId)));
    }

    @PostMapping("/order/{orderId}/analyze")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN', 'STUDIO_ADMIN', 'ADMIN', 'PHOTOGRAPHER', 'VIDEOGRAPHER', 'EDITOR')")
    @Operation(summary = "Re-run AI duplicate/blur analysis for photos not yet analyzed in this order")
    public ResponseEntity<ApiResponse<PhotoDto.GalleryStats>> reanalyze(@PathVariable Long orderId) {
        return ResponseEntity.ok(ApiResponse.success("Analysis complete", photoService.reanalyze(orderId)));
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

    @PostMapping("/order/{orderId}/push-to-drive")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN', 'STUDIO_ADMIN', 'ADMIN', 'PHOTOGRAPHER', 'VIDEOGRAPHER', 'EDITOR')")
    @Operation(summary = "Push all photos for an order to the studio's connected Google Drive")
    public ResponseEntity<ApiResponse<DriveDto.PushResponse>> pushToDrive(@PathVariable Long orderId) {
        return ResponseEntity.ok(ApiResponse.success(googleDriveService.pushOrderToDrive(orderId)));
    }

    @DeleteMapping("/bulk")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN', 'STUDIO_ADMIN', 'ADMIN', 'PHOTOGRAPHER')")
    @Operation(summary = "Delete multiple photos at once (e.g. applying AI-reviewed removals)")
    public ResponseEntity<ApiResponse<PhotoDto.BulkDeleteResponse>> bulkDelete(
            @RequestBody PhotoDto.BulkDeleteRequest request) {
        PhotoDto.BulkDeleteResponse result = photoService.bulkDelete(request.getPhotoIds());
        return ResponseEntity.ok(ApiResponse.success(result.getDeleted() + " photo(s) deleted", result));
    }
}
