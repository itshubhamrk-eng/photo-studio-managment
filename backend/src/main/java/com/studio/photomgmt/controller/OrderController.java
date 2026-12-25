package com.studio.photomgmt.controller;

import com.studio.photomgmt.dto.OrderDto;
import com.studio.photomgmt.entity.Order;
import com.studio.photomgmt.service.OrderService;
import com.studio.photomgmt.util.ApiResponse;
import com.studio.photomgmt.util.PageResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/orders")
@RequiredArgsConstructor
@Tag(name = "Orders", description = "Photography booking/order management")
public class OrderController {

    private final OrderService orderService;

    @GetMapping
    @Operation(summary = "Get all orders with filters")
    public ResponseEntity<ApiResponse<PageResponse<OrderDto.SummaryResponse>>> getAll(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) Order.OrderStatus status,
            @RequestParam(required = false) Order.EventType eventType,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestParam(required = false) Long clientId,
            @RequestParam(required = false) String search) {
        return ResponseEntity.ok(ApiResponse.success(
            orderService.getAll(page, size, status, eventType, startDate, endDate, clientId, search)));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get order details")
    public ResponseEntity<ApiResponse<OrderDto.Response>> getById(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(orderService.getById(id)));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN', 'STUDIO_ADMIN', 'ADMIN', 'PHOTOGRAPHER', 'VIDEOGRAPHER')")
    @Operation(summary = "Create new order/booking")
    public ResponseEntity<ApiResponse<OrderDto.Response>> create(
            @Valid @RequestBody OrderDto.CreateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(ApiResponse.success("Order created", orderService.create(request)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN', 'STUDIO_ADMIN', 'ADMIN', 'PHOTOGRAPHER', 'VIDEOGRAPHER')")
    @Operation(summary = "Update order")
    public ResponseEntity<ApiResponse<OrderDto.Response>> update(
            @PathVariable Long id,
            @RequestBody OrderDto.UpdateRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Order updated", orderService.update(id, request)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN', 'STUDIO_ADMIN', 'ADMIN')")
    @Operation(summary = "Delete order")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable Long id) {
        orderService.delete(id);
        return ResponseEntity.ok(ApiResponse.success("Order deleted", null));
    }

    @GetMapping("/upcoming")
    @Operation(summary = "Get upcoming events")
    public ResponseEntity<ApiResponse<List<OrderDto.SummaryResponse>>> upcoming(
            @RequestParam(defaultValue = "30") int days) {
        return ResponseEntity.ok(ApiResponse.success(orderService.getUpcomingEvents(days)));
    }
}
