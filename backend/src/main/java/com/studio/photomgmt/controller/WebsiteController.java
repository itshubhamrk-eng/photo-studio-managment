package com.studio.photomgmt.controller;

import com.studio.photomgmt.dto.WebsiteConfigDto;
import com.studio.photomgmt.service.WebsiteService;
import com.studio.photomgmt.util.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/website")
@RequiredArgsConstructor
@Tag(name = "Website", description = "Studio website configuration")
public class WebsiteController {

    private final WebsiteService websiteService;

    @GetMapping
    @Operation(summary = "Get current studio's website configuration")
    public ResponseEntity<ApiResponse<WebsiteConfigDto.Response>> get() {
        return ResponseEntity.ok(ApiResponse.success(websiteService.getForCurrentStudio()));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN','STUDIO_ADMIN','ADMIN')")
    @Operation(summary = "Create or update studio website configuration")
    public ResponseEntity<ApiResponse<WebsiteConfigDto.Response>> save(
            @Valid @RequestBody WebsiteConfigDto.SaveRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Website configuration saved", websiteService.save(request)));
    }
}
