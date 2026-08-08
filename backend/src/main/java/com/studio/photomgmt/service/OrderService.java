package com.studio.photomgmt.service;

import com.studio.photomgmt.dto.ClientDto;
import com.studio.photomgmt.dto.OrderDto;
import com.studio.photomgmt.dto.UserDto;
import com.studio.photomgmt.entity.*;
import com.studio.photomgmt.exception.ResourceNotFoundException;
import com.studio.photomgmt.repository.*;
import com.studio.photomgmt.security.TenantContext;
import com.studio.photomgmt.util.PageResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.studio.photomgmt.entity.Payment;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.Year;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class OrderService {

    private final OrderRepository          orderRepository;
    private final ClientRepository         clientRepository;
    private final UserRepository           userRepository;
    private final StudioRepository         studioRepository;
    private final WorkflowStatusRepository workflowStatusRepository;
    private final PaymentRepository        paymentRepository;
    private final AlbumRepository          albumRepository;
    private final TenantContext            tenant;

    @Transactional(readOnly = true)
    public PageResponse<OrderDto.SummaryResponse> getAll(int page, int size,
            Order.OrderStatus status, Order.EventType eventType,
            LocalDate startDate, LocalDate endDate) {
        var pageable  = PageRequest.of(page, size, Sort.by("eventDate").descending());
        Long studioId = tenant.resolveStudio(null);
        var pageData  = (studioId != null)
            ? orderRepository.filterByStudio(studioId, status, eventType, startDate, endDate, pageable)
            : orderRepository.filterOrders(status, eventType, startDate, endDate, pageable);
        return PageResponse.from(pageData.map(this::toSummary));
    }

    @Transactional(readOnly = true)
    public OrderDto.Response getById(Long id) {
        return toResponse(findById(id));
    }

    public OrderDto.Response create(OrderDto.CreateRequest request) {
        Long studioId = tenant.resolveStudio(null);
        Studio studio = studioRepository.findById(studioId)
            .orElseThrow(() -> new ResourceNotFoundException("Studio", studioId));

        Client client = clientRepository.findById(request.getClientId())
            .orElseThrow(() -> new ResourceNotFoundException("Client", request.getClientId()));

        BigDecimal pending = (request.getTotalAmount() != null && request.getAdvanceAmount() != null)
            ? request.getTotalAmount().subtract(request.getAdvanceAmount())
            : request.getTotalAmount();

        List<User> photographers = request.getPhotographerIds() != null
            ? userRepository.findAllById(request.getPhotographerIds())
            : List.of();

        Order order = Order.builder()
            .orderNumber(generateOrderNumber())
            .studio(studio)
            .client(client)
            .eventType(request.getEventType())
            .eventDate(request.getEventDate())
            .location(request.getLocation())
            .venue(request.getVenue())
            .packageName(request.getPackageName())
            .totalAmount(request.getTotalAmount())
            .advanceAmount(request.getAdvanceAmount())
            .pendingAmount(pending)
            .photographers(photographers)
            .status(Order.OrderStatus.CONFIRMED)
            .notes(request.getNotes())
            .createdBy(tenant.currentUsername())
            .build();

        order = orderRepository.save(order);

        // Auto-create advance payment record if advance > 0
        if (request.getAdvanceAmount() != null
                && request.getAdvanceAmount().compareTo(BigDecimal.ZERO) > 0) {
            paymentRepository.save(Payment.builder()
                .order(order)
                .amount(request.getAdvanceAmount())
                .paymentDate(LocalDate.now())
                .paymentMode(Payment.PaymentMode.CASH)
                .status(Payment.PaymentStatus.PAID)
                .notes("Advance collected at booking")
                .createdBy(tenant.currentUsername())
                .build());
        }

        WorkflowStatus workflow = WorkflowStatus.builder()
            .order(order)
            .currentStage(WorkflowStatus.WorkflowStage.BOOKING_CONFIRMED)
            .build();
        workflowStatusRepository.save(workflow);

        return toResponse(order);
    }

    public OrderDto.Response update(Long id, OrderDto.UpdateRequest request) {
        Order order = findById(id);
        if (request.getEventType() != null) order.setEventType(request.getEventType());
        if (request.getEventDate() != null) order.setEventDate(request.getEventDate());
        if (request.getLocation() != null) order.setLocation(request.getLocation());
        if (request.getVenue() != null) order.setVenue(request.getVenue());
        if (request.getPackageName() != null) order.setPackageName(request.getPackageName());
        if (request.getTotalAmount() != null) order.setTotalAmount(request.getTotalAmount());
        if (request.getAdvanceAmount() != null) {
            order.setAdvanceAmount(request.getAdvanceAmount());
            if (order.getTotalAmount() != null) {
                order.setPendingAmount(order.getTotalAmount().subtract(request.getAdvanceAmount()));
            }
        }
        if (request.getStatus() != null) {
            order.setStatus(request.getStatus());
            if (request.getStatus() == Order.OrderStatus.ALBUM_DESIGNING
                    && albumRepository.findByOrderId(order.getId()).isEmpty()) {
                albumRepository.save(Album.builder()
                    .order(order)
                    .status(Album.AlbumStatus.PENDING)
                    .createdBy(tenant.currentUsername())
                    .build());
            }
        }
        if (request.getNotes() != null) order.setNotes(request.getNotes());
        if (request.getPhotographerIds() != null) {
            order.setPhotographers(userRepository.findAllById(request.getPhotographerIds()));
        }
        return toResponse(orderRepository.save(order));
    }

    public void delete(Long id) {
        orderRepository.delete(findById(id));
    }

    @Transactional(readOnly = true)
    public List<OrderDto.SummaryResponse> getUpcomingEvents(int days) {
        LocalDate today    = LocalDate.now();
        LocalDate until    = today.plusDays(days);
        Long studioId      = tenant.resolveStudio(null);
        List<Order> orders = (studioId != null)
            ? orderRepository.findUpcomingByStudio(studioId, today, until)
            : orderRepository.findUpcomingEvents(today, until);
        return orders.stream().map(this::toSummary).collect(Collectors.toList());
    }

    private Order findById(Long id) {
        Order o = orderRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Order", id));
        if (!tenant.isSystemAdmin()) {
            Long studioId = tenant.studioId();
            if (studioId != null && !studioId.equals(o.getStudio().getId())) {
                throw new SecurityException("Access denied to order from another studio");
            }
        }
        return o;
    }

    private String generateOrderNumber() {
        String year = String.valueOf(Year.now().getValue());
        long count = orderRepository.count() + 1;
        return "ORD-" + year + "-" + String.format("%04d", count);
    }

    private OrderDto.SummaryResponse toSummary(Order o) {
        OrderDto.SummaryResponse r = new OrderDto.SummaryResponse();
        r.setId(o.getId());
        r.setOrderNumber(o.getOrderNumber());
        r.setClientName(o.getClient().getName());
        r.setClientMobile(o.getClient().getMobile());
        r.setEventType(o.getEventType());
        r.setEventDate(o.getEventDate());
        r.setLocation(o.getLocation());
        r.setTotalAmount(o.getTotalAmount());
        r.setPendingAmount(o.getPendingAmount());
        r.setStatus(o.getStatus());
        return r;
    }

    private OrderDto.Response toResponse(Order o) {
        OrderDto.Response r = new OrderDto.Response();
        r.setId(o.getId());
        r.setOrderNumber(o.getOrderNumber());
        r.setEventType(o.getEventType());
        r.setEventDate(o.getEventDate());
        r.setLocation(o.getLocation());
        r.setVenue(o.getVenue());
        r.setPackageName(o.getPackageName());
        r.setTotalAmount(o.getTotalAmount());
        r.setAdvanceAmount(o.getAdvanceAmount());
        r.setPendingAmount(o.getPendingAmount());
        r.setStatus(o.getStatus());
        r.setNotes(o.getNotes());
        r.setCreatedAt(o.getCreatedAt());

        ClientDto.Response cr = new ClientDto.Response();
        cr.setId(o.getClient().getId());
        cr.setName(o.getClient().getName());
        cr.setMobile(o.getClient().getMobile());
        cr.setEmail(o.getClient().getEmail());
        r.setClient(cr);

        if (o.getPhotographers() != null) {
            r.setPhotographers(o.getPhotographers().stream().map(u -> {
                UserDto.Response ur = new UserDto.Response();
                ur.setId(u.getId());
                ur.setFullName(u.getFullName());
                ur.setUsername(u.getUsername());
                return ur;
            }).collect(Collectors.toList()));
        }
        return r;
    }

}
