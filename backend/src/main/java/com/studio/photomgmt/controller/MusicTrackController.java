package com.studio.photomgmt.controller;

import com.studio.photomgmt.dto.MusicTrackDto;
import com.studio.photomgmt.service.MusicTrackService;
import com.studio.photomgmt.util.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;

@RestController
@RequestMapping("/music-tracks")
@RequiredArgsConstructor
@Tag(name = "Music Tracks", description = "Studio-level reusable background-music library for highlight reels")
public class MusicTrackController {

    private final MusicTrackService musicTrackService;

    @GetMapping
    @Operation(summary = "Get all music tracks for the studio")
    public ResponseEntity<ApiResponse<List<MusicTrackDto.Response>>> getAll() {
        return ResponseEntity.ok(ApiResponse.success(musicTrackService.getAll()));
    }

    @GetMapping("/active")
    @Operation(summary = "Get active music tracks for pickers (e.g. reel generation)")
    public ResponseEntity<ApiResponse<List<MusicTrackDto.Response>>> getActive() {
        return ResponseEntity.ok(ApiResponse.success(musicTrackService.getActive()));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN', 'STUDIO_ADMIN', 'ADMIN', 'MANAGER')")
    @Operation(summary = "Upload a new music track to the studio's library")
    public ResponseEntity<ApiResponse<MusicTrackDto.Response>> upload(
            @RequestParam String trackName,
            @RequestParam("file") MultipartFile file) throws IOException {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(ApiResponse.success("Music track uploaded", musicTrackService.upload(trackName, file)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN', 'STUDIO_ADMIN', 'ADMIN', 'MANAGER')")
    @Operation(summary = "Update music track name/active/sort order")
    public ResponseEntity<ApiResponse<MusicTrackDto.Response>> update(
            @PathVariable Long id,
            @Valid @RequestBody MusicTrackDto.UpdateRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Music track updated", musicTrackService.update(id, request)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'STUDIO_ADMIN', 'SYSTEM_ADMIN')")
    @Operation(summary = "Delete a music track")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable Long id) {
        musicTrackService.delete(id);
        return ResponseEntity.ok(ApiResponse.success("Music track deleted", null));
    }
}
