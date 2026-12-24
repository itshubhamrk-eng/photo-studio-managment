package com.studio.photomgmt.service;

import com.studio.photomgmt.exception.BusinessException;
import com.studio.photomgmt.dto.LeadDto;
import com.studio.photomgmt.entity.*;
import com.studio.photomgmt.exception.ResourceNotFoundException;
import com.studio.photomgmt.repository.*;
import com.studio.photomgmt.security.TenantContext;
import com.studio.photomgmt.util.PageResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.Year;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class LeadService {

    private final LeadRepository           leadRepository;
    private final LeadFollowUpRepository   followUpRepository;
    private final StudioRepository         studioRepository;
    private final UserRepository           userRepository;
    private final ClientRepository         clientRepository;
    private final OrderRepository          orderRepository;
    private final OrderNumberGenerator     orderNumbers;
    private final WorkflowStatusRepository workflowStatusRepository;
    private final NotificationRepository   notificationRepository;
    private final TenantContext            tenant;

    // - Queries -

    @Transactional(readOnly = true)
    public PageResponse<LeadDto.SummaryResponse> getAll(
            int page, int size,
            Lead.LeadStatus status, Lead.LeadSource source,
            String search) {
        var pageable  = PageRequest.of(page, size, Sort.by("createdAt").descending());
        Long studioId = tenant.resolveStudio(null);

        var pageData = (search != null && !search.isBlank())
            ? leadRepository.searchByStudio(studioId, search, pageable)
            : leadRepository.filterByStudio(studioId, status, source, pageable);

        return PageResponse.from(pageData.map(this::toSummary));
    }

    @Transactional(readOnly = true)
    public LeadDto.Response getById(Long id) {
        return toResponse(findAndVerify(id));
    }

    @Transactional(readOnly = true)
    public LeadDto.StatsResponse getStats() {
        Long studioId = tenant.resolveStudio(null);
        LocalDateTime todayStart = LocalDate.now().atStartOfDay();
        LocalDateTime todayEnd   = todayStart.plusDays(1);

        LeadDto.StatsResponse stats = new LeadDto.StatsResponse();
        stats.setTotal(leadRepository.countByStudioId(studioId));
        stats.setNewCount(leadRepository.countByStudioIdAndStatus(studioId, Lead.LeadStatus.NEW));
        stats.setContactedCount(leadRepository.countByStudioIdAndStatus(studioId, Lead.LeadStatus.CONTACTED));
        stats.setFollowUpCount(leadRepository.countByStudioIdAndStatus(studioId, Lead.LeadStatus.FOLLOW_UP));
        stats.setQuotationSentCount(leadRepository.countByStudioIdAndStatus(studioId, Lead.LeadStatus.QUOTATION_SENT));
        stats.setConfirmedCount(leadRepository.countByStudioIdAndStatus(studioId, Lead.LeadStatus.CONFIRMED));
        stats.setConvertedCount(leadRepository.countByStudioIdAndStatus(studioId, Lead.LeadStatus.CONVERTED));
        stats.setLostCount(leadRepository.countByStudioIdAndStatus(studioId, Lead.LeadStatus.LOST));
        stats.setTodayInquiries(leadRepository.countTodaysInquiries(studioId, todayStart, todayEnd));
        stats.setPendingFollowUps(leadRepository.countByStudioIdAndStatus(studioId, Lead.LeadStatus.FOLLOW_UP));
        return stats;
    }

    // - Mutations -

    /** Internal creation by authenticated studio staff. */
    public LeadDto.Response create(LeadDto.CreateRequest request) {
        Long studioId = tenant.resolveStudio(null);
        Studio studio = studioRepository.findById(studioId)
            .orElseThrow(() -> new ResourceNotFoundException("Studio", studioId));

        Lead lead = Lead.builder()
            .studio(studio)
            .name(request.getName())
            .mobile(request.getMobile())
            .email(request.getEmail())
            .source(request.getSource() != null ? request.getSource() : Lead.LeadSource.MANUAL)
            .eventType(request.getEventType())
            .eventDate(request.getEventDate())
            .location(request.getLocation())
            .budget(request.getBudget())
            .message(request.getMessage())
            .status(Lead.LeadStatus.NEW)
            .build();

        return toResponse(leadRepository.save(lead));
    }

    /** Called by the public website endpoint - no authenticated user. */
    public LeadDto.Response createFromWebsite(Long studioId, LeadDto.WebsiteInquiryRequest request) {
        Studio studio = studioRepository.findById(studioId)
            .orElseThrow(() -> new ResourceNotFoundException("Studio", studioId));

        Lead lead = Lead.builder()
            .studio(studio)
            .name(request.getName())
            .mobile(request.getMobile())
            .email(request.getEmail())
            .source(Lead.LeadSource.WEBSITE)
            .eventType(request.getEventType())
            .eventDate(request.getEventDate())
            .location(request.getLocation())
            .budget(request.getBudget())
            .message(request.getMessage())
            .status(Lead.LeadStatus.NEW)
            .build();

        lead = leadRepository.save(lead);
        notifyStudioAdmins(lead);
        return toResponse(lead);
    }

    public LeadDto.Response updateStatus(Long id, LeadDto.UpdateStatusRequest request) {
        Lead lead = findAndVerify(id);
        if (request.getStatus() != null) {
            lead.setStatus(request.getStatus());
        }
        lead = leadRepository.save(lead);

        if (request.getNotes() != null && !request.getNotes().isBlank()) {
            LeadFollowUp note = LeadFollowUp.builder()
                .lead(lead)
                .notes(request.getNotes())
                .statusAfter(lead.getStatus())
                .createdByName(tenant.currentUsername())
                .build();
            followUpRepository.save(note);
        }
        return toResponse(lead);
    }

    public LeadDto.Response assign(Long id, LeadDto.AssignRequest request) {
        Lead lead = findAndVerify(id);
        if (request.getAssignedToId() != null) {
            User assignee = userRepository.findById(request.getAssignedToId())
                .filter(u -> lead.getStudio().getId().equals(u.getStudioId()))
                .orElseThrow(() -> new ResourceNotFoundException("User", request.getAssignedToId()));
            lead.setAssignedTo(assignee);
            lead.setAssignedAt(LocalDateTime.now());
            lead.setAssignedByName(tenant.currentUsername());
        } else {
            lead.setAssignedTo(null);
            lead.setAssignedAt(null);
        }
        return toResponse(leadRepository.save(lead));
    }

    public LeadDto.FollowUpResponse addFollowUp(Long id, LeadDto.AddFollowUpRequest request) {
        Lead lead = findAndVerify(id);
        if (request.getStatusAfter() != null) {
            lead.setStatus(request.getStatusAfter());
            leadRepository.save(lead);
        }
        LeadFollowUp followUp = LeadFollowUp.builder()
            .lead(lead)
            .notes(request.getNotes())
            .statusAfter(request.getStatusAfter())
            .nextFollowUpDate(request.getNextFollowUpDate())
            .createdByName(tenant.currentUsername())
            .build();
        return toFollowUpResponse(followUpRepository.save(followUp));
    }

    public LeadDto.ConvertResponse convertToBooking(Long id) {
        Lead lead = findAndVerify(id);
        if (lead.getStatus() == Lead.LeadStatus.CONVERTED) {
            throw new BusinessException("This lead is already converted to a booking");
        }
        Long studioId = lead.getStudio().getId();
        Studio studio = lead.getStudio();

        // Find or create client
        Client client = clientRepository.findFirstByStudioIdAndMobile(studioId, lead.getMobile())
            .orElseGet(() -> {
                Client c = Client.builder()
                    .studio(studio)
                    .name(lead.getName())
                    .mobile(lead.getMobile())
                    .email(lead.getEmail())
                    .createdBy(tenant.currentUsername())
                    .build();
                return clientRepository.save(c);
            });

        // Map Lead.EventType to Order.EventType
        Order.EventType orderEventType = null;
        if (lead.getEventType() != null) {
            try { orderEventType = Order.EventType.valueOf(lead.getEventType().name()); }
            catch (IllegalArgumentException ignored) {}
        }

        String orderNumber = orderNumbers.next();

        Order order = Order.builder()
            .orderNumber(orderNumber)
            .studio(studio)
            .client(client)
            .eventType(orderEventType != null ? orderEventType : Order.EventType.OTHER)
            .eventDate(lead.getEventDate() != null ? lead.getEventDate() : LocalDate.now().plusDays(30))
            .location(lead.getLocation())
            .totalAmount(lead.getBudget() != null ? lead.getBudget() : BigDecimal.ZERO)
            .advanceAmount(BigDecimal.ZERO)
            .pendingAmount(lead.getBudget() != null ? lead.getBudget() : BigDecimal.ZERO)
            .status(Order.OrderStatus.INQUIRY)
            .notes("Converted from lead #" + lead.getId() + (lead.getMessage() != null ? " - " + lead.getMessage() : ""))
            .createdBy(tenant.currentUsername())
            .build();

        order = orderRepository.save(order);

        WorkflowStatus workflow = WorkflowStatus.builder()
            .order(order)
            .currentStage(WorkflowStatus.WorkflowStage.BOOKING_CONFIRMED)
            .build();
        workflowStatusRepository.save(workflow);

        lead.setStatus(Lead.LeadStatus.CONVERTED);
        lead.setConvertedOrderId(order.getId());
        lead.setConvertedClientId(client.getId());
        lead.setConvertedAt(LocalDateTime.now());
        leadRepository.save(lead);

        LeadDto.ConvertResponse response = new LeadDto.ConvertResponse();
        response.setLeadId(lead.getId());
        response.setClientId(client.getId());
        response.setOrderId(order.getId());
        response.setMessage("Lead converted - Client #" + client.getId() + ", Order " + order.getOrderNumber());
        return response;
    }

    public void delete(Long id) {
        leadRepository.delete(findAndVerify(id));
    }

    // - Helpers -

    private Lead findAndVerify(Long id) {
        Lead lead = leadRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Lead", id));
        if (!tenant.isSystemAdmin()) {
            Long own = tenant.studioId();
            if (own != null && !own.equals(lead.getStudio().getId())) {
                throw new SecurityException("Access denied to lead from another studio");
            }
        }
        return lead;
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void notifyStudioAdmins(Lead lead) {
        try {
            List<User> admins = userRepository.findAll().stream()
                .filter(u -> u.getStudioId() != null
                    && u.getStudioId().equals(lead.getStudio().getId())
                    && u.getRoles().stream().anyMatch(r ->
                        r.getName() == Role.RoleName.ROLE_STUDIO_ADMIN
                        || r.getName() == Role.RoleName.ROLE_ADMIN
                        || r.getName() == Role.RoleName.ROLE_MANAGER))
                .collect(Collectors.toList());

            for (User admin : admins) {
                notificationRepository.save(Notification.builder()
                    .user(admin)
                    .title("New Website Lead: " + lead.getName())
                    .message("Inquiry from " + lead.getMobile()
                        + (lead.getEventType() != null ? " for " + lead.getEventType().name() : ""))
                    .type(Notification.NotificationType.LEAD_INQUIRY)
                    .referenceId(lead.getId())
                    .referenceType("LEAD")
                    .build());
            }
        } catch (Exception ignored) {}
    }

    private LeadDto.SummaryResponse toSummary(Lead l) {
        LeadDto.SummaryResponse r = new LeadDto.SummaryResponse();
        r.setId(l.getId());
        r.setName(l.getName());
        r.setMobile(l.getMobile());
        r.setEmail(l.getEmail());
        r.setSource(l.getSource());
        r.setEventType(l.getEventType());
        r.setEventDate(l.getEventDate());
        r.setLocation(l.getLocation());
        r.setBudget(l.getBudget());
        r.setStatus(l.getStatus());
        r.setAssignedToName(l.getAssignedTo() != null ? l.getAssignedTo().getFullName() : null);
        r.setFollowUpCount((int) followUpRepository.countByLeadId(l.getId()));
        r.setCreatedAt(l.getCreatedAt());
        r.setUpdatedAt(l.getUpdatedAt());
        return r;
    }

    private LeadDto.Response toResponse(Lead l) {
        LeadDto.Response r = new LeadDto.Response();
        r.setId(l.getId());
        r.setStudioId(l.getStudio().getId());
        r.setName(l.getName());
        r.setMobile(l.getMobile());
        r.setEmail(l.getEmail());
        r.setSource(l.getSource());
        r.setEventType(l.getEventType());
        r.setEventDate(l.getEventDate());
        r.setLocation(l.getLocation());
        r.setBudget(l.getBudget());
        r.setMessage(l.getMessage());
        r.setStatus(l.getStatus());
        if (l.getAssignedTo() != null) {
            r.setAssignedToId(l.getAssignedTo().getId());
            r.setAssignedToName(l.getAssignedTo().getFullName());
        }
        r.setAssignedAt(l.getAssignedAt());
        r.setAssignedByName(l.getAssignedByName());
        List<LeadFollowUp> fus = followUpRepository.findByLeadIdOrderByCreatedAtAsc(l.getId());
        r.setFollowUps(fus.stream().map(this::toFollowUpResponse).collect(Collectors.toList()));
        r.setConvertedOrderId(l.getConvertedOrderId());
        r.setConvertedClientId(l.getConvertedClientId());
        r.setConvertedAt(l.getConvertedAt());
        r.setCreatedAt(l.getCreatedAt());
        r.setUpdatedAt(l.getUpdatedAt());
        return r;
    }

    private LeadDto.FollowUpResponse toFollowUpResponse(LeadFollowUp f) {
        LeadDto.FollowUpResponse r = new LeadDto.FollowUpResponse();
        r.setId(f.getId());
        r.setNotes(f.getNotes());
        r.setStatusAfter(f.getStatusAfter());
        r.setNextFollowUpDate(f.getNextFollowUpDate());
        r.setCreatedByName(f.getCreatedByName());
        r.setCreatedAt(f.getCreatedAt());
        return r;
    }
}
