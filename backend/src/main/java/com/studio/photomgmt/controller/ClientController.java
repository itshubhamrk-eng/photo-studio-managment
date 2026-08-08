package com.studio.photomgmt.controller;

import com.studio.photomgmt.dto.ClientDto;
import com.studio.photomgmt.service.ClientService;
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
@RequestMapping("/clients")
@RequiredArgsConstructor
@Tag(name = "Clients", description = "Client management")
public class ClientController {

    private final ClientService clientService;

    @GetMapping
    @Operation(summary = "Get all clients with pagination and search")
    public ResponseEntity<ApiResponse<PageResponse<ClientDto.Response>>> getAll(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "createdAt") String sort,
            @RequestParam(required = false) String search) {
        return ResponseEntity.ok(ApiResponse.success(clientService.getAll(page, size, sort, search)));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get client by ID")
    public ResponseEntity<ApiResponse<ClientDto.Response>> getById(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(clientService.getById(id)));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN', 'STUDIO_ADMIN', 'ADMIN', 'PHOTOGRAPHER', 'VIDEOGRAPHER')")
    @Operation(summary = "Create new client")
    public ResponseEntity<ApiResponse<ClientDto.Response>> create(
            @Valid @RequestBody ClientDto.CreateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(ApiResponse.success("Client created", clientService.create(request)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN', 'STUDIO_ADMIN', 'ADMIN', 'PHOTOGRAPHER', 'VIDEOGRAPHER')")
    @Operation(summary = "Update client")
    public ResponseEntity<ApiResponse<ClientDto.Response>> update(
            @PathVariable Long id,
            @Valid @RequestBody ClientDto.UpdateRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Client updated", clientService.update(id, request)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'STUDIO_ADMIN', 'SYSTEM_ADMIN')")
    @Operation(summary = "Delete client")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable Long id) {
        clientService.delete(id);
        return ResponseEntity.ok(ApiResponse.success("Client deleted", null));
    }
}
