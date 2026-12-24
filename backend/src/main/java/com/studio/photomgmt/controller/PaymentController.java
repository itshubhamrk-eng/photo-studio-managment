package com.studio.photomgmt.controller;

import com.studio.photomgmt.dto.PaymentDto;
import com.studio.photomgmt.service.PaymentService;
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
@RequestMapping("/payments")
@RequiredArgsConstructor
@Tag(name = "Payments", description = "Installment payment management")
public class PaymentController {

    private final PaymentService paymentService;

    @GetMapping("/order/{orderId}")
    @Operation(summary = "Get payments for an order")
    public ResponseEntity<ApiResponse<List<PaymentDto.Response>>> getByOrder(@PathVariable Long orderId) {
        return ResponseEntity.ok(ApiResponse.success(paymentService.getByOrder(orderId)));
    }

    @GetMapping("/overdue")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN', 'STUDIO_ADMIN', 'ADMIN', 'MANAGER', 'ACCOUNTANT')")
    @Operation(summary = "Get overdue payments")
    public ResponseEntity<ApiResponse<List<PaymentDto.Response>>> getOverdue() {
        return ResponseEntity.ok(ApiResponse.success(paymentService.getOverdue()));
    }

    @GetMapping("/recent")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN', 'STUDIO_ADMIN', 'ADMIN', 'MANAGER', 'ACCOUNTANT')")
    @Operation(summary = "Get recent payments across all orders")
    public ResponseEntity<ApiResponse<List<PaymentDto.Response>>> getRecent(
            @RequestParam(defaultValue = "50") int size) {
        return ResponseEntity.ok(ApiResponse.success(paymentService.getRecent(size)));
    }

    @GetMapping("/upcoming")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN', 'STUDIO_ADMIN', 'ADMIN', 'MANAGER', 'ACCOUNTANT')")
    @Operation(summary = "Get upcoming due payments")
    public ResponseEntity<ApiResponse<List<PaymentDto.Response>>> getUpcoming(
            @RequestParam(defaultValue = "7") int days) {
        return ResponseEntity.ok(ApiResponse.success(paymentService.getUpcomingDue(days)));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN', 'STUDIO_ADMIN', 'ADMIN', 'MANAGER', 'ACCOUNTANT', 'PHOTOGRAPHER', 'VIDEOGRAPHER')")
    @Operation(summary = "Record a payment")
    public ResponseEntity<ApiResponse<PaymentDto.Response>> create(
            @Valid @RequestBody PaymentDto.CreateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(ApiResponse.success("Payment recorded", paymentService.create(request)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN', 'STUDIO_ADMIN', 'ADMIN', 'MANAGER', 'ACCOUNTANT', 'PHOTOGRAPHER', 'VIDEOGRAPHER')")
    @Operation(summary = "Update payment")
    public ResponseEntity<ApiResponse<PaymentDto.Response>> update(
            @PathVariable Long id,
            @Valid @RequestBody PaymentDto.UpdateRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Payment updated", paymentService.update(id, request)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN', 'STUDIO_ADMIN', 'ADMIN')")
    @Operation(summary = "Delete payment")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable Long id) {
        paymentService.delete(id);
        return ResponseEntity.ok(ApiResponse.success("Payment deleted", null));
    }
}
