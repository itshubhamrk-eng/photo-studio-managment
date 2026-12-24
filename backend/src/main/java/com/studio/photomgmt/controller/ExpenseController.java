package com.studio.photomgmt.controller;

import com.studio.photomgmt.dto.ExpenseDto;
import com.studio.photomgmt.entity.Expense;
import com.studio.photomgmt.service.ExpenseService;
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
@RequestMapping("/expenses")
@RequiredArgsConstructor
@Tag(name = "Expenses", description = "Business expense management")
public class ExpenseController {

    private final ExpenseService expenseService;

    @GetMapping
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN', 'STUDIO_ADMIN', 'ADMIN', 'MANAGER', 'ACCOUNTANT')")
    @Operation(summary = "Get all expenses")
    public ResponseEntity<ApiResponse<PageResponse<ExpenseDto.Response>>> getAll(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) Expense.ExpenseCategory category) {
        return ResponseEntity.ok(ApiResponse.success(expenseService.getAll(page, size, category)));
    }

    @GetMapping("/order/{orderId}")
    @Operation(summary = "Get expenses for an order")
    public ResponseEntity<ApiResponse<List<ExpenseDto.Response>>> getByOrder(@PathVariable Long orderId) {
        return ResponseEntity.ok(ApiResponse.success(expenseService.getByOrder(orderId)));
    }

    @GetMapping("/category-breakdown")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN', 'STUDIO_ADMIN', 'ADMIN', 'MANAGER', 'ACCOUNTANT')")
    @Operation(summary = "Get expense breakdown by category")
    public ResponseEntity<ApiResponse<List<ExpenseDto.CategorySummary>>> getCategoryBreakdown(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate start,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate end) {
        return ResponseEntity.ok(ApiResponse.success(expenseService.getCategoryBreakdown(start, end)));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN', 'STUDIO_ADMIN', 'ADMIN', 'MANAGER', 'ACCOUNTANT', 'PHOTOGRAPHER', 'VIDEOGRAPHER')")
    @Operation(summary = "Add expense")
    public ResponseEntity<ApiResponse<ExpenseDto.Response>> create(
            @Valid @RequestBody ExpenseDto.CreateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(ApiResponse.success("Expense added", expenseService.create(request)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN', 'STUDIO_ADMIN', 'ADMIN')")
    @Operation(summary = "Delete expense")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable Long id) {
        expenseService.delete(id);
        return ResponseEntity.ok(ApiResponse.success("Expense deleted", null));
    }
}
