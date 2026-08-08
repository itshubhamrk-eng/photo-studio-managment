package com.studio.photomgmt.controller;

import com.studio.photomgmt.dto.SupportTicketDto;
import com.studio.photomgmt.entity.SupportTicket;
import com.studio.photomgmt.service.SupportTicketService;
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
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/support-tickets")
@RequiredArgsConstructor
@Tag(name = "Support Tickets", description = "Studio support ticket management")
public class SupportTicketController {

    private final SupportTicketService supportTicketService;

    @GetMapping
    @Operation(summary = "List tickets (studio-scoped or all for system admin)")
    public ResponseEntity<ApiResponse<PageResponse<SupportTicketDto.SummaryResponse>>> getAll(
            @RequestParam(defaultValue = "0")  int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) SupportTicket.TicketStatus status,
            @RequestParam(required = false) SupportTicket.TicketPriority priority,
            @RequestParam(required = false) SupportTicket.TicketCategory category,
            @RequestParam(required = false) Long studioId) {
        return ResponseEntity.ok(ApiResponse.success(
            supportTicketService.getAll(page, size, status, priority, category, studioId)));
    }

    @GetMapping("/stats")
    @Operation(summary = "Get ticket statistics")
    public ResponseEntity<ApiResponse<SupportTicketDto.StatsResponse>> getStats() {
        return ResponseEntity.ok(ApiResponse.success(supportTicketService.getStats()));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get ticket details with conversation")
    public ResponseEntity<ApiResponse<SupportTicketDto.Response>> getById(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(supportTicketService.getById(id)));
    }

    @PostMapping
    @Operation(summary = "Create a new support ticket")
    public ResponseEntity<ApiResponse<SupportTicketDto.Response>> create(
            @Valid @RequestBody SupportTicketDto.CreateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(ApiResponse.success("Ticket created successfully", supportTicketService.create(request)));
    }

    @PutMapping("/{id}/status")
    @PreAuthorize("hasRole('SYSTEM_ADMIN')")
    @Operation(summary = "Update ticket status (System Admin only)")
    public ResponseEntity<ApiResponse<SupportTicketDto.Response>> updateStatus(
            @PathVariable Long id,
            @Valid @RequestBody SupportTicketDto.UpdateStatusRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Status updated", supportTicketService.updateStatus(id, request)));
    }

    @PutMapping("/{id}/assign")
    @PreAuthorize("hasRole('SYSTEM_ADMIN')")
    @Operation(summary = "Assign ticket to a user (System Admin only)")
    public ResponseEntity<ApiResponse<SupportTicketDto.Response>> assign(
            @PathVariable Long id,
            @RequestBody SupportTicketDto.AssignRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Ticket assigned", supportTicketService.assignTicket(id, request)));
    }

    @PostMapping("/{id}/replies")
    @Operation(summary = "Add a reply to a ticket")
    public ResponseEntity<ApiResponse<SupportTicketDto.ReplyResponse>> addReply(
            @PathVariable Long id,
            @Valid @RequestBody SupportTicketDto.ReplyRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(ApiResponse.success("Reply added", supportTicketService.addReply(id, request)));
    }

    @PostMapping("/{id}/close")
    @Operation(summary = "Close a ticket")
    public ResponseEntity<ApiResponse<SupportTicketDto.Response>> close(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success("Ticket closed", supportTicketService.closeTicket(id)));
    }

    @PostMapping("/{id}/reopen")
    @PreAuthorize("hasRole('SYSTEM_ADMIN')")
    @Operation(summary = "Reopen a closed ticket (System Admin only)")
    public ResponseEntity<ApiResponse<SupportTicketDto.Response>> reopen(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success("Ticket reopened", supportTicketService.reopenTicket(id)));
    }

    @PostMapping("/{id}/attachments")
    @Operation(summary = "Upload a photo or video attachment linked to a reply")
    public ResponseEntity<ApiResponse<SupportTicketDto.AttachmentResponse>> uploadAttachment(
            @PathVariable Long id,
            @RequestParam(required = false) Long replyId,
            @RequestParam("file") MultipartFile file) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(ApiResponse.success("Attachment uploaded",
                supportTicketService.uploadAttachment(id, replyId, file)));
    }
}
