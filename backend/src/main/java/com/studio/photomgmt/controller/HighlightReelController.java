package com.studio.photomgmt.controller;

import com.studio.photomgmt.dto.HighlightReelDto;
import com.studio.photomgmt.service.HighlightReelService;
import com.studio.photomgmt.util.ApiResponse;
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
@RequestMapping("/highlight-reels")
@RequiredArgsConstructor
@Tag(name = "Highlight Reels", description = "AI-assisted highlight reel generation from uploaded event footage")
public class HighlightReelController {

    private final HighlightReelService highlightReelService;

    @PostMapping("/generate/{orderId}")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN', 'STUDIO_ADMIN', 'ADMIN', 'PHOTOGRAPHER', 'VIDEOGRAPHER', 'EDITOR')")
    @Operation(summary = "Queue AI highlight reel generation for an order's uploaded video clips")
    public ResponseEntity<ApiResponse<HighlightReelDto.Response>> generate(
            @PathVariable Long orderId,
            @Valid @RequestBody HighlightReelDto.GenerateRequest request) {
        return ResponseEntity.status(HttpStatus.ACCEPTED)
            .body(ApiResponse.success("Highlight reel queued", highlightReelService.generate(orderId, request)));
    }

    @GetMapping("/order/{orderId}")
    @Operation(summary = "Get highlight reel generation history for an order")
    public ResponseEntity<ApiResponse<List<HighlightReelDto.Response>>> getHistory(@PathVariable Long orderId) {
        return ResponseEntity.ok(ApiResponse.success(highlightReelService.getHistory(orderId)));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get a highlight reel's status/result (poll target while QUEUED/PROCESSING)")
    public ResponseEntity<ApiResponse<HighlightReelDto.Response>> getById(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(highlightReelService.getById(id)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN', 'STUDIO_ADMIN', 'ADMIN', 'PHOTOGRAPHER', 'VIDEOGRAPHER')")
    @Operation(summary = "Delete a highlight reel")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable Long id) {
        highlightReelService.delete(id);
        return ResponseEntity.ok(ApiResponse.success("Highlight reel deleted", null));
    }
}
