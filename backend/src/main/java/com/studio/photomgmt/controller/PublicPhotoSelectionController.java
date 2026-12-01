package com.studio.photomgmt.controller;

import com.studio.photomgmt.dto.PhotoSelectionDto;
import com.studio.photomgmt.service.PhotoSelectionService;
import com.studio.photomgmt.util.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.StreamingResponseBody;

import java.io.InputStream;
import java.nio.file.Files;
import java.util.zip.Deflater;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;

/**
 * Unauthenticated endpoints (see SecurityConfig PUBLIC_URLS) for clients selecting photos.
 * Access is controlled by the unguessable link key + 6-digit code, after which every call
 * carries a scoped token in the {@value #TOKEN_HEADER} header — deliberately not
 * {@code Authorization}, so it never reaches the staff JWT filter.
 */
@RestController
@RequestMapping("/public/selection")
@RequiredArgsConstructor
@Slf4j
@Tag(name = "Photo Selection (client)", description = "Public client gallery — link key + access code")
public class PublicPhotoSelectionController {

    static final String TOKEN_HEADER = "X-Selection-Token";

    private final PhotoSelectionService selectionService;

    @GetMapping("/{accessKey}")
    @Operation(summary = "Studio name + event shown on the access-code screen")
    public ResponseEntity<ApiResponse<PhotoSelectionDto.PublicInfo>> info(@PathVariable String accessKey) {
        return ResponseEntity.ok(ApiResponse.success(selectionService.clientInfo(accessKey)));
    }

    @PostMapping("/{accessKey}/verify")
    @Operation(summary = "Check the 6-digit access code and get a selection token")
    public ResponseEntity<ApiResponse<PhotoSelectionDto.VerifyResponse>> verify(
            @PathVariable String accessKey, @Valid @RequestBody PhotoSelectionDto.VerifyRequest request) {
        return ResponseEntity.ok(ApiResponse.success(selectionService.clientVerify(accessKey, request.getPin())));
    }

    @GetMapping("/{accessKey}/gallery")
    public ResponseEntity<ApiResponse<PhotoSelectionDto.Gallery>> gallery(
            @PathVariable String accessKey, @RequestHeader(value = TOKEN_HEADER, required = false) String token) {
        return ResponseEntity.ok(ApiResponse.success(selectionService.clientGallery(accessKey, token)));
    }

    @PutMapping("/{accessKey}/photos/{photoId}/select")
    public ResponseEntity<ApiResponse<PhotoSelectionDto.ToggleResponse>> toggle(
            @PathVariable String accessKey, @PathVariable Long photoId,
            @RequestHeader(value = TOKEN_HEADER, required = false) String token,
            @RequestBody PhotoSelectionDto.ToggleRequest request) {
        return ResponseEntity.ok(ApiResponse.success(
            selectionService.clientToggle(accessKey, token, photoId, request.isSelected())));
    }

    @PutMapping("/{accessKey}/photos/{photoId}/comment")
    public ResponseEntity<ApiResponse<Void>> comment(
            @PathVariable String accessKey, @PathVariable Long photoId,
            @RequestHeader(value = TOKEN_HEADER, required = false) String token,
            @Valid @RequestBody PhotoSelectionDto.CommentRequest request) {
        selectionService.clientComment(accessKey, token, photoId, request.getComment());
        return ResponseEntity.ok(ApiResponse.success("Comment saved", null));
    }

    @PostMapping("/{accessKey}/submit")
    @Operation(summary = "Submit the final selection (locks it until the studio unlocks)")
    public ResponseEntity<ApiResponse<PhotoSelectionDto.Gallery>> submit(
            @PathVariable String accessKey, @RequestHeader(value = TOKEN_HEADER, required = false) String token) {
        return ResponseEntity.ok(ApiResponse.success("Selection submitted", selectionService.clientSubmit(accessKey, token)));
    }

    /** Studio ZIP download; authorised by the short-lived token from POST /photo-selection/.../download-link. */
    @GetMapping("/download/{token}")
    public ResponseEntity<StreamingResponseBody> download(@PathVariable String token) {
        PhotoSelectionService.ZipPlan plan = selectionService.planDownload(token);
        StreamingResponseBody body = out -> {
            try (ZipOutputStream zip = new ZipOutputStream(out)) {
                zip.setLevel(Deflater.NO_COMPRESSION); // photos are already compressed
                for (PhotoSelectionService.ZipItem item : plan.items()) {
                    if (!Files.isRegularFile(item.path())) {
                        log.warn("Selection ZIP: missing file {}", item.path());
                        continue;
                    }
                    zip.putNextEntry(new ZipEntry(item.entryName()));
                    try (InputStream in = Files.newInputStream(item.path())) {
                        in.transferTo(zip);
                    }
                    zip.closeEntry();
                }
            }
        };
        return ResponseEntity.ok()
            .contentType(MediaType.parseMediaType("application/zip"))
            .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment()
                .filename(plan.zipFileName()).build().toString())
            .body(body);
    }
}
