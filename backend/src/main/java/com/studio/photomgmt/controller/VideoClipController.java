package com.studio.photomgmt.controller;

import com.studio.photomgmt.dto.VideoClipDto;
import com.studio.photomgmt.service.VideoClipService;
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
@RequestMapping("/video-clips")
@RequiredArgsConstructor
@Tag(name = "Video Clips", description = "Raw event footage upload, source material for AI highlight reels")
public class VideoClipController {

    private final VideoClipService videoClipService;

    @PostMapping("/upload/{orderId}")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN', 'STUDIO_ADMIN', 'ADMIN', 'PHOTOGRAPHER', 'VIDEOGRAPHER', 'EDITOR')")
    @Operation(summary = "Upload raw video clips for an order")
    public ResponseEntity<ApiResponse<VideoClipDto.UploadResponse>> upload(
            @PathVariable Long orderId,
            @RequestParam("files") List<MultipartFile> files) {
        return ResponseEntity.ok(ApiResponse.success(videoClipService.uploadClips(orderId, files)));
    }

    @GetMapping("/order/{orderId}")
    @Operation(summary = "Get video clips for an order")
    public ResponseEntity<ApiResponse<List<VideoClipDto.Response>>> getClips(@PathVariable Long orderId) {
        return ResponseEntity.ok(ApiResponse.success(videoClipService.getClips(orderId)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN', 'STUDIO_ADMIN', 'ADMIN', 'PHOTOGRAPHER', 'VIDEOGRAPHER')")
    @Operation(summary = "Delete a video clip")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable Long id) {
        videoClipService.delete(id);
        return ResponseEntity.ok(ApiResponse.success("Video clip deleted", null));
    }
}
