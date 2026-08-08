package com.studio.photomgmt.controller;

import com.studio.photomgmt.dto.LeadDto;
import com.studio.photomgmt.dto.WebsiteConfigDto;
import com.studio.photomgmt.service.LeadService;
import com.studio.photomgmt.service.WebsiteService;
import com.studio.photomgmt.util.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/public/website")
@RequiredArgsConstructor
@Tag(name = "Public Website", description = "Public studio website — no authentication required")
public class PublicWebsiteController {

    private final WebsiteService websiteService;
    private final LeadService    leadService;

    @GetMapping("/{slug}")
    @Operation(summary = "Get public studio website info by slug")
    public ResponseEntity<ApiResponse<WebsiteConfigDto.PublicResponse>> getWebsite(
            @PathVariable String slug) {
        return ResponseEntity.ok(ApiResponse.success(websiteService.getPublicBySlug(slug)));
    }

    @PostMapping("/{slug}/inquiry")
    @Operation(summary = "Submit a website inquiry — creates a lead in the studio's CRM")
    public ResponseEntity<ApiResponse<LeadDto.Response>> submitInquiry(
            @PathVariable String slug,
            @Valid @RequestBody LeadDto.WebsiteInquiryRequest request) {
        Long studioId = websiteService.resolveStudioIdBySlug(slug);
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(ApiResponse.success("Inquiry submitted — we'll contact you soon!",
                leadService.createFromWebsite(studioId, request)));
    }
}
