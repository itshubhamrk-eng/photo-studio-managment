package com.studio.photomgmt.controller;

import com.studio.photomgmt.dto.ImpersonationDto;
import com.studio.photomgmt.service.ImpersonationService;
import com.studio.photomgmt.util.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/system-admin")
@RequiredArgsConstructor
@Tag(name = "Impersonation", description = "Studio impersonation — System Admin only")
public class ImpersonationController {

    private final ImpersonationService impersonationService;

    @PostMapping("/impersonate/{studioId}")
    @PreAuthorize("hasRole('SYSTEM_ADMIN')")
    @Operation(summary = "Start impersonating a studio admin. Returns a short-lived impersonation token.")
    public ResponseEntity<ApiResponse<ImpersonationDto.ImpersonateResponse>> impersonate(
            @PathVariable Long studioId,
            HttpServletRequest request) {
        return ResponseEntity.ok(ApiResponse.success(
            "Impersonation started",
            impersonationService.impersonate(studioId, request)
        ));
    }

    @PostMapping("/exit-impersonation")
    @PreAuthorize("hasRole('SYSTEM_ADMIN')")
    @Operation(summary = "End impersonation session and record logout time in audit log.")
    public ResponseEntity<ApiResponse<Void>> exitImpersonation(@RequestParam Long auditId) {
        impersonationService.exitImpersonation(auditId);
        return ResponseEntity.ok(ApiResponse.success("Impersonation ended", null));
    }
}
