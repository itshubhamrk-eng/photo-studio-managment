package com.studio.photomgmt.service;

import com.studio.photomgmt.dto.PaymentDto;
import com.studio.photomgmt.entity.Order;
import com.studio.photomgmt.entity.Payment;
import com.studio.photomgmt.exception.ResourceNotFoundException;
import com.studio.photomgmt.repository.OrderRepository;
import com.studio.photomgmt.repository.PaymentRepository;
import com.studio.photomgmt.security.TenantContext;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class PaymentService {

    private final PaymentRepository paymentRepository;
    private final OrderRepository   orderRepository;
    private final TenantContext     tenant;

    @Transactional(readOnly = true)
    public List<PaymentDto.Response> getByOrder(Long orderId) {
        enforceOrderAccess(orderId);
        return paymentRepository.findByOrderId(orderId)
            .stream().map(this::toResponse).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<PaymentDto.Response> getOverdue() {
        LocalDate today = LocalDate.now();
        Long studioId   = tenant.resolveStudio(null);
        var payments    = (studioId != null)
            ? paymentRepository.findOverdueByStudio(studioId, today)
            : paymentRepository.findOverduePayments(today);
        return payments.stream().map(this::toResponse).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<PaymentDto.Response> getRecent(int size) {
        var pageable  = PageRequest.of(0, size);
        Long studioId = tenant.resolveStudio(null);
        var payments  = (studioId != null)
            ? paymentRepository.findRecentByStudio(studioId, pageable)
            : paymentRepository.findRecentPayments(pageable);
        return payments.stream().map(this::toResponse).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<PaymentDto.Response> getUpcomingDue(int days) {
        LocalDate start = LocalDate.now();
        LocalDate end   = start.plusDays(days);
        Long studioId   = tenant.resolveStudio(null);
        var payments    = (studioId != null)
            ? paymentRepository.findUpcomingByStudio(studioId, start, end)
            : paymentRepository.findUpcomingDuePayments(start, end);
        return payments.stream().map(this::toResponse).collect(Collectors.toList());
    }

    public PaymentDto.Response create(PaymentDto.CreateRequest request) {
        Order order = orderRepository.findById(request.getOrderId())
            .orElseThrow(() -> new ResourceNotFoundException("Order", request.getOrderId()));
        enforceOrderOwnership(order);

        Payment payment = Payment.builder()
            .order(order)
            .amount(request.getAmount())
            .paymentDate(request.getPaymentDate())
            .dueDate(request.getDueDate())
            .paymentMode(request.getPaymentMode())
            .transactionId(request.getTransactionId())
            .notes(request.getNotes())
            .status(request.getPaymentDate() != null ? Payment.PaymentStatus.PAID : Payment.PaymentStatus.PENDING)
            .createdBy(tenant.currentUsername())
            .build();

        payment = paymentRepository.save(payment);
        updateOrderPendingAmount(order);
        return toResponse(payment);
    }

    public PaymentDto.Response update(Long id, PaymentDto.UpdateRequest request) {
        Payment payment = paymentRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Payment", id));
        enforceOrderOwnership(payment.getOrder());

        if (request.getAmount() != null) payment.setAmount(request.getAmount());
        if (request.getPaymentDate() != null) payment.setPaymentDate(request.getPaymentDate());
        if (request.getDueDate() != null) payment.setDueDate(request.getDueDate());
        if (request.getPaymentMode() != null) payment.setPaymentMode(request.getPaymentMode());
        if (request.getStatus() != null) payment.setStatus(request.getStatus());
        if (request.getTransactionId() != null) payment.setTransactionId(request.getTransactionId());
        if (request.getReceiptNumber() != null) payment.setReceiptNumber(request.getReceiptNumber());
        if (request.getNotes() != null) payment.setNotes(request.getNotes());

        payment = paymentRepository.save(payment);
        updateOrderPendingAmount(payment.getOrder());
        return toResponse(payment);
    }

    public void delete(Long id) {
        Payment payment = paymentRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Payment", id));
        enforceOrderOwnership(payment.getOrder());
        Order order = payment.getOrder();
        paymentRepository.delete(payment);
        updateOrderPendingAmount(order);
    }

    private void enforceOrderAccess(Long orderId) {
        if (tenant.isSystemAdmin()) return;
        Order order = orderRepository.findById(orderId)
            .orElseThrow(() -> new ResourceNotFoundException("Order", orderId));
        enforceOrderOwnership(order);
    }

    private void enforceOrderOwnership(Order order) {
        if (tenant.isSystemAdmin()) return;
        Long studioId = tenant.studioId();
        if (studioId != null && !studioId.equals(order.getStudio().getId())) {
            throw new SecurityException("Access denied to payment from another studio");
        }
    }

    private void updateOrderPendingAmount(Order order) {
        BigDecimal paid = paymentRepository.sumPaidAmountByOrder(order.getId());
        if (paid == null) paid = BigDecimal.ZERO;
        if (order.getTotalAmount() != null) {
            order.setPendingAmount(order.getTotalAmount().subtract(paid));
            orderRepository.save(order);
        }
    }

    private PaymentDto.Response toResponse(Payment p) {
        PaymentDto.Response r = new PaymentDto.Response();
        r.setId(p.getId());
        r.setOrderId(p.getOrder().getId());
        r.setOrderNumber(p.getOrder().getOrderNumber());
        r.setClientName(p.getOrder().getClient().getName());
        r.setAmount(p.getAmount());
        r.setPaymentDate(p.getPaymentDate());
        r.setDueDate(p.getDueDate());
        r.setPaymentMode(p.getPaymentMode());
        r.setStatus(p.getStatus());
        r.setTransactionId(p.getTransactionId());
        r.setReceiptNumber(p.getReceiptNumber());
        r.setNotes(p.getNotes());
        r.setCreatedAt(p.getCreatedAt());
        return r;
    }
}
