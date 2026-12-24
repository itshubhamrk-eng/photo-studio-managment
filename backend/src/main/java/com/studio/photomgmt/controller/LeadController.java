package com.studio.photomgmt.controller;

import com.studio.photomgmt.dto.LeadDto;
import com.studio.photomgmt.entity.Lead;
import com.studio.photomgmt.service.LeadService;
import com.studio.photomgmt.util.ApiResponse;
import com.studio.photomgmt.util.PageResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/leads")
@RequiredArgsConstructor
@Tag(name = "Leads", description = "Lead management and CRM")
public class LeadController {

    private final LeadService leadService;

    @GetMapping
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN','STUDIO_ADMIN','ADMIN','MANAGER')")
    @Operation(summary = "List leads with filters and pagination")
    public ResponseEntity<ApiResponse<PageResponse<LeadDto.SummaryResponse>>> getAll(
            @RequestParam(defaultValue = "0")  int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) Lead.LeadStatus status,
            @RequestParam(required = false) Lead.LeadSource source,
            @RequestParam(required = false) String search) {
        return ResponseEntity.ok(ApiResponse.success(leadService.getAll(page, size, status, source, search)));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN','STUDIO_ADMIN','ADMIN','MANAGER')")
    @Operation(summary = "Get lead by ID")
    public ResponseEntity<ApiResponse<LeadDto.Response>> getById(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(leadService.getById(id)));
    }

    @GetMapping("/stats")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN','STUDIO_ADMIN','ADMIN','MANAGER')")
    @Operation(summary = "Lead statistics for the studio dashboard")
    public ResponseEntity<ApiResponse<LeadDto.StatsResponse>> getStats() {
        return ResponseEntity.ok(ApiResponse.success(leadService.getStats()));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN','STUDIO_ADMIN','ADMIN','MANAGER')")
    @Operation(summary = "Manually create a lead")
    public ResponseEntity<ApiResponse<LeadDto.Response>> create(
            @Valid @RequestBody LeadDto.CreateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(ApiResponse.success("Lead created", leadService.create(request)));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN','STUDIO_ADMIN','ADMIN','MANAGER')")
    @Operation(summary = "Update lead status")
    public ResponseEntity<ApiResponse<LeadDto.Response>> updateStatus(
            @PathVariable Long id,
            @RequestBody LeadDto.UpdateStatusRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Status updated", leadService.updateStatus(id, request)));
    }

    @PatchMapping("/{id}/assign")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN','STUDIO_ADMIN','ADMIN','MANAGER')")
    @Operation(summary = "Assign lead to a team member")
    public ResponseEntity<ApiResponse<LeadDto.Response>> assign(
            @PathVariable Long id,
            @RequestBody LeadDto.AssignRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Lead assigned", leadService.assign(id, request)));
    }

    @PostMapping("/{id}/follow-up")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN','STUDIO_ADMIN','ADMIN','MANAGER')")
    @Operation(summary = "Add a follow-up note")
    public ResponseEntity<ApiResponse<LeadDto.FollowUpResponse>> addFollowUp(
            @PathVariable Long id,
            @Valid @RequestBody LeadDto.AddFollowUpRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(ApiResponse.success("Follow-up added", leadService.addFollowUp(id, request)));
    }

    @PostMapping("/{id}/convert")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN','STUDIO_ADMIN','ADMIN','MANAGER')")
    @Operation(summary = "Convert lead to booking (creates Client + Order)")
    public ResponseEntity<ApiResponse<LeadDto.ConvertResponse>> convertToBooking(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success("Lead converted to booking", leadService.convertToBooking(id)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN','STUDIO_ADMIN','ADMIN')")
    @Operation(summary = "Delete lead")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable Long id) {
        leadService.delete(id);
        return ResponseEntity.ok(ApiResponse.success("Lead deleted", null));
    }
}
