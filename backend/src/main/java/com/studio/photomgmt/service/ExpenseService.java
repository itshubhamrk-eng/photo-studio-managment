package com.studio.photomgmt.service;

import com.studio.photomgmt.dto.ExpenseDto;
import com.studio.photomgmt.entity.Expense;
import com.studio.photomgmt.entity.Order;
import com.studio.photomgmt.exception.ResourceNotFoundException;
import com.studio.photomgmt.repository.ExpenseRepository;
import com.studio.photomgmt.repository.OrderRepository;
import com.studio.photomgmt.security.TenantContext;
import com.studio.photomgmt.util.PageResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class ExpenseService {

    private final ExpenseRepository expenseRepository;
    private final OrderRepository   orderRepository;
    private final TenantContext     tenant;

    @Transactional(readOnly = true)
    public PageResponse<ExpenseDto.Response> getAll(int page, int size, Expense.ExpenseCategory category) {
        var pageable  = PageRequest.of(page, size, Sort.by("expenseDate").descending());
        Long studioId = tenant.resolveStudio(null);
        var pageData  = (studioId != null)
            ? (category != null
                ? expenseRepository.findByStudioIdAndCategory(studioId, category, pageable)
                : expenseRepository.findByStudioId(studioId, pageable))
            : (category != null
                ? expenseRepository.findByCategory(category, pageable)
                : expenseRepository.findAll(pageable));
        return PageResponse.from(pageData.map(this::toResponse));
    }

    @Transactional(readOnly = true)
    public List<ExpenseDto.Response> getByOrder(Long orderId) {
        enforceOrderAccess(orderId);
        return expenseRepository.findByOrderId(orderId)
            .stream().map(this::toResponse).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<ExpenseDto.CategorySummary> getCategoryBreakdown(LocalDate start, LocalDate end) {
        Long studioId = tenant.resolveStudio(null);
        var rows = (studioId != null)
            ? expenseRepository.expenseByCategoryAndStudio(studioId, start, end)
            : expenseRepository.expenseByCategory(start, end);
        return rows.stream().map(row -> {
            ExpenseDto.CategorySummary cs = new ExpenseDto.CategorySummary();
            cs.setCategory((Expense.ExpenseCategory) row[0]);
            cs.setTotalAmount((java.math.BigDecimal) row[1]);
            return cs;
        }).collect(Collectors.toList());
    }

    public ExpenseDto.Response create(ExpenseDto.CreateRequest request) {
        Long studioId = tenant.resolveStudio(null);

        Expense expense = Expense.builder()
            .category(request.getCategory())
            .amount(request.getAmount())
            .expenseDate(request.getExpenseDate())
            .notes(request.getNotes())
            .studioId(studioId)
            .createdBy(tenant.currentUsername())
            .build();

        if (request.getOrderId() != null) {
            Order order = orderRepository.findById(request.getOrderId())
                .orElseThrow(() -> new ResourceNotFoundException("Order", request.getOrderId()));
            if (studioId != null && !studioId.equals(order.getStudio().getId())) {
                throw new SecurityException("Cannot create expense for an order from another studio");
            }
            expense.setOrder(order);
            if (expense.getStudioId() == null) {
                expense.setStudioId(order.getStudio().getId());
            }
        }
        return toResponse(expenseRepository.save(expense));
    }

    public void delete(Long id) {
        Expense expense = expenseRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Expense", id));
        if (!tenant.isSystemAdmin()) {
            Long studioId = tenant.studioId();
            Long expenseStudio = expense.getStudioId() != null
                ? expense.getStudioId()
                : (expense.getOrder() != null ? expense.getOrder().getStudio().getId() : null);
            if (studioId != null && !studioId.equals(expenseStudio)) {
                throw new SecurityException("Access denied to expense from another studio");
            }
        }
        expenseRepository.delete(expense);
    }

    private void enforceOrderAccess(Long orderId) {
        if (tenant.isSystemAdmin()) return;
        Order order = orderRepository.findById(orderId)
            .orElseThrow(() -> new ResourceNotFoundException("Order", orderId));
        Long studioId = tenant.studioId();
        if (studioId != null && !studioId.equals(order.getStudio().getId())) {
            throw new SecurityException("Access denied to order from another studio");
        }
    }

    private ExpenseDto.Response toResponse(Expense e) {
        ExpenseDto.Response r = new ExpenseDto.Response();
        r.setId(e.getId());
        r.setCategory(e.getCategory());
        r.setAmount(e.getAmount());
        r.setExpenseDate(e.getExpenseDate());
        r.setNotes(e.getNotes());
        r.setReceiptPath(e.getReceiptPath());
        r.setCreatedAt(e.getCreatedAt());
        if (e.getOrder() != null) {
            r.setOrderId(e.getOrder().getId());
            r.setOrderNumber(e.getOrder().getOrderNumber());
        }
        return r;
    }
}
