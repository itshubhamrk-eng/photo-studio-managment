package com.studio.photomgmt.controller;

import com.studio.photomgmt.dto.DriveDto;
import com.studio.photomgmt.service.GoogleDriveService;
import com.studio.photomgmt.util.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.view.RedirectView;

@RestController
@RequestMapping("/integrations/google-drive")
@RequiredArgsConstructor
@Tag(name = "Integrations", description = "Google Drive client-delivery integration")
public class IntegrationController {

    private final GoogleDriveService googleDriveService;

    @GetMapping("/connect")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN', 'STUDIO_ADMIN', 'ADMIN')")
    @Operation(summary = "Get the Google consent URL to connect this studio's Drive account")
    public ResponseEntity<ApiResponse<DriveDto.ConnectResponse>> connect() {
        DriveDto.ConnectResponse response = new DriveDto.ConnectResponse();
        response.setUrl(googleDriveService.buildConsentUrl());
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    /** Public — this is Google redirecting the user's browser, not an authenticated API call. */
    @GetMapping("/callback")
    @Operation(summary = "OAuth callback Google redirects to after consent")
    public RedirectView callback(@RequestParam String code, @RequestParam String state) {
        return new RedirectView(googleDriveService.handleCallback(code, state));
    }

    @GetMapping("/status")
    @Operation(summary = "Current studio's Google Drive connection status")
    public ResponseEntity<ApiResponse<DriveDto.StatusResponse>> status() {
        return ResponseEntity.ok(ApiResponse.success(googleDriveService.getStatus()));
    }

    @DeleteMapping("/disconnect")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN', 'STUDIO_ADMIN', 'ADMIN')")
    @Operation(summary = "Disconnect this studio's Google Drive account")
    public ResponseEntity<ApiResponse<Void>> disconnect() {
        googleDriveService.disconnect();
        return ResponseEntity.ok(ApiResponse.success("Google Drive disconnected", null));
    }
}
