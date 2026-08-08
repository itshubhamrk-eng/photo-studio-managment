package com.studio.photomgmt.controller;

import com.studio.photomgmt.dto.InvoiceDto;
import com.studio.photomgmt.service.InvoiceService;
import com.studio.photomgmt.util.ApiResponse;
import com.studio.photomgmt.util.PageResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/invoices")
@RequiredArgsConstructor
@Tag(name = "Invoices", description = "GST tax invoice generation for orders")
public class InvoiceController {

    private final InvoiceService invoiceService;

    @GetMapping
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN','STUDIO_ADMIN','ADMIN','MANAGER','ACCOUNTANT')")
    @Operation(summary = "List generated invoices for the current studio")
    public ResponseEntity<ApiResponse<PageResponse<InvoiceDto.Response>>> getAll(
            @RequestParam(defaultValue = "0")  int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(ApiResponse.success(invoiceService.getAll(page, size)));
    }

    @GetMapping("/order/{orderId}")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN','STUDIO_ADMIN','ADMIN','MANAGER','ACCOUNTANT')")
    @Operation(summary = "Get the invoice generated for an order, if any")
    public ResponseEntity<ApiResponse<InvoiceDto.Response>> getByOrder(@PathVariable Long orderId) {
        return ResponseEntity.ok(ApiResponse.success(invoiceService.getByOrder(orderId)));
    }

    @PostMapping("/order/{orderId}/generate")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN','STUDIO_ADMIN','ADMIN','MANAGER','ACCOUNTANT')")
    @Operation(summary = "Generate (or fetch existing) GST invoice for an order")
    public ResponseEntity<ApiResponse<InvoiceDto.Response>> generate(
            @PathVariable Long orderId,
            @RequestBody(required = false) InvoiceDto.GenerateRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Invoice generated", invoiceService.generate(orderId, request)));
    }

    @GetMapping("/order/{orderId}/pdf")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN','STUDIO_ADMIN','ADMIN','MANAGER','ACCOUNTANT')")
    @Operation(summary = "Download the GST invoice PDF for an order")
    public ResponseEntity<byte[]> downloadPdf(@PathVariable Long orderId) {
        byte[] pdf = invoiceService.renderPdf(orderId);
        return ResponseEntity.ok()
            .contentType(MediaType.APPLICATION_PDF)
            .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"invoice-" + orderId + ".pdf\"")
            .body(pdf);
    }
}
