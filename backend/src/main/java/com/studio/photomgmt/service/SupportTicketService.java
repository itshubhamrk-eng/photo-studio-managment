package com.studio.photomgmt.service;

import com.studio.photomgmt.dto.SupportTicketDto;
import com.studio.photomgmt.entity.*;
import com.studio.photomgmt.exception.ResourceNotFoundException;
import com.studio.photomgmt.repository.*;
import com.studio.photomgmt.security.TenantContext;
import com.studio.photomgmt.util.PageResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.*;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class SupportTicketService {

    private final SupportTicketRepository   ticketRepository;
    private final TicketReplyRepository     replyRepository;
    private final TicketAttachmentRepository attachmentRepository;
    private final UserRepository            userRepository;
    private final StudioRepository          studioRepository;
    private final NotificationRepository    notificationRepository;
    private final TenantContext             tenant;

    @Value("${storage.local.base-path:./uploads}")
    private String basePath;

    @Transactional(readOnly = true)
    public PageResponse<SupportTicketDto.SummaryResponse> getAll(
            int page, int size,
            SupportTicket.TicketStatus status,
            SupportTicket.TicketPriority priority,
            SupportTicket.TicketCategory category,
            Long studioId) {

        var pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());

        if (tenant.isSystemAdmin()) {
            var pageData = ticketRepository.filterAll(studioId, status, priority, category, pageable);
            return PageResponse.from(pageData.map(this::toSummary));
        } else {
            Long myStudioId = tenant.studioId();
            var pageData = ticketRepository.filterByStudio(myStudioId, status, priority, category, pageable);
            return PageResponse.from(pageData.map(this::toSummary));
        }
    }

    @Transactional(readOnly = true)
    public SupportTicketDto.Response getById(Long id) {
        return toResponse(findAndVerify(id));
    }

    public SupportTicketDto.Response create(SupportTicketDto.CreateRequest request) {
        Long studioId = tenant.studioId();
        Studio studio = studioRepository.findById(studioId)
            .orElseThrow(() -> new ResourceNotFoundException("Studio", studioId));
        User createdBy = tenant.currentUser();

        SupportTicket ticket = SupportTicket.builder()
            .ticketNumber(generateTicketNumber())
            .studio(studio)
            .studioName(studio.getStudioName())
            .createdBy(createdBy)
            .subject(request.getSubject())
            .description(request.getDescription())
            .category(request.getCategory())
            .priority(request.getPriority())
            .status(SupportTicket.TicketStatus.NEW)
            .build();

        ticket = ticketRepository.save(ticket);
        notifySystemAdminsNewTicket(ticket);
        return toResponse(ticket);
    }

    public SupportTicketDto.Response updateStatus(Long id, SupportTicketDto.UpdateStatusRequest request) {
        SupportTicket ticket = findAndVerify(id);
        SupportTicket.TicketStatus newStatus = request.getStatus();

        ticket.setStatus(newStatus);
        if (newStatus == SupportTicket.TicketStatus.RESOLVED && ticket.getResolvedAt() == null) {
            ticket.setResolvedAt(LocalDateTime.now());
        }
        if (newStatus == SupportTicket.TicketStatus.CLOSED && ticket.getClosedAt() == null) {
            ticket.setClosedAt(LocalDateTime.now());
        }

        ticket = ticketRepository.save(ticket);
        notifyUser(ticket.getCreatedBy(), "Ticket Status Updated",
            "Ticket " + ticket.getTicketNumber() + " status changed to " + newStatus.name().replace('_', ' '),
            ticket.getId());
        return toResponse(ticket);
    }

    public SupportTicketDto.Response assignTicket(Long id, SupportTicketDto.AssignRequest request) {
        if (!tenant.isSystemAdmin()) throw new SecurityException("Only System Admin can assign tickets");
        SupportTicket ticket = findAndVerify(id);

        if (request.getAssignedToId() != null) {
            User assignee = userRepository.findById(request.getAssignedToId())
                .orElseThrow(() -> new ResourceNotFoundException("User", request.getAssignedToId()));
            ticket.setAssignedTo(assignee);
        } else {
            ticket.setAssignedTo(null);
        }
        if (ticket.getStatus() == SupportTicket.TicketStatus.NEW) {
            ticket.setStatus(SupportTicket.TicketStatus.OPEN);
        }
        return toResponse(ticketRepository.save(ticket));
    }

    public SupportTicketDto.ReplyResponse addReply(Long ticketId, SupportTicketDto.ReplyRequest request) {
        SupportTicket ticket = findAndVerify(ticketId);
        User repliedBy = tenant.currentUser();
        boolean isSystemAdmin = tenant.isSystemAdmin();

        if (isSystemAdmin && ticket.getFirstResponseAt() == null) {
            ticket.setFirstResponseAt(LocalDateTime.now());
        }
        if (isSystemAdmin && ticket.getStatus() == SupportTicket.TicketStatus.NEW) {
            ticket.setStatus(SupportTicket.TicketStatus.IN_PROGRESS);
        } else if (isSystemAdmin && ticket.getStatus() == SupportTicket.TicketStatus.OPEN) {
            ticket.setStatus(SupportTicket.TicketStatus.IN_PROGRESS);
        } else if (!isSystemAdmin && ticket.getStatus() == SupportTicket.TicketStatus.WAITING_FOR_CUSTOMER) {
            ticket.setStatus(SupportTicket.TicketStatus.OPEN);
        }

        TicketReply reply = TicketReply.builder()
            .ticket(ticket)
            .repliedBy(repliedBy)
            .message(request.getMessage())
            .internal(request.isInternal())
            .build();

        reply = replyRepository.save(reply);
        ticketRepository.save(ticket);

        if (isSystemAdmin) {
            notifyUser(ticket.getCreatedBy(),
                "New Reply on Ticket " + ticket.getTicketNumber(),
                request.getMessage(), ticket.getId());
        }
        return toReplyResponse(reply, isSystemAdmin);
    }

    public SupportTicketDto.Response closeTicket(Long id) {
        SupportTicket ticket = findAndVerify(id);
        ticket.setStatus(SupportTicket.TicketStatus.CLOSED);
        ticket.setClosedAt(LocalDateTime.now());
        ticket = ticketRepository.save(ticket);
        notifyUser(ticket.getCreatedBy(), "Ticket Closed",
            "Ticket " + ticket.getTicketNumber() + " has been closed.", ticket.getId());
        return toResponse(ticket);
    }

    public SupportTicketDto.Response reopenTicket(Long id) {
        if (!tenant.isSystemAdmin()) throw new SecurityException("Only System Admin can reopen tickets");
        SupportTicket ticket = findAndVerify(id);
        ticket.setStatus(SupportTicket.TicketStatus.REOPENED);
        ticket.setClosedAt(null);
        ticket = ticketRepository.save(ticket);
        notifyUser(ticket.getCreatedBy(), "Ticket Reopened",
            "Ticket " + ticket.getTicketNumber() + " has been reopened.", ticket.getId());
        return toResponse(ticket);
    }

    @Transactional(readOnly = true)
    public SupportTicketDto.StatsResponse getStats() {
        if (tenant.isSystemAdmin()) {
            return SupportTicketDto.StatsResponse.builder()
                .total(ticketRepository.count())
                .newCount(ticketRepository.countByStatus(SupportTicket.TicketStatus.NEW))
                .openCount(ticketRepository.countByStatus(SupportTicket.TicketStatus.OPEN))
                .inProgressCount(ticketRepository.countByStatus(SupportTicket.TicketStatus.IN_PROGRESS))
                .waitingCount(ticketRepository.countByStatus(SupportTicket.TicketStatus.WAITING_FOR_CUSTOMER))
                .resolvedCount(ticketRepository.countByStatus(SupportTicket.TicketStatus.RESOLVED))
                .closedCount(ticketRepository.countByStatus(SupportTicket.TicketStatus.CLOSED))
                .criticalCount(ticketRepository.countByPriorityAndStatusNot(
                    SupportTicket.TicketPriority.CRITICAL, SupportTicket.TicketStatus.CLOSED))
                .highCount(ticketRepository.countByPriorityAndStatusNot(
                    SupportTicket.TicketPriority.HIGH, SupportTicket.TicketStatus.CLOSED))
                .build();
        } else {
            Long studioId = tenant.studioId();
            return SupportTicketDto.StatsResponse.builder()
                .total(ticketRepository.countByStudioId(studioId))
                .newCount(ticketRepository.countByStudioIdAndStatus(studioId, SupportTicket.TicketStatus.NEW))
                .openCount(ticketRepository.countByStudioIdAndStatus(studioId, SupportTicket.TicketStatus.OPEN))
                .inProgressCount(ticketRepository.countByStudioIdAndStatus(studioId, SupportTicket.TicketStatus.IN_PROGRESS))
                .waitingCount(ticketRepository.countByStudioIdAndStatus(studioId, SupportTicket.TicketStatus.WAITING_FOR_CUSTOMER))
                .resolvedCount(ticketRepository.countByStudioIdAndStatus(studioId, SupportTicket.TicketStatus.RESOLVED))
                .closedCount(ticketRepository.countByStudioIdAndStatus(studioId, SupportTicket.TicketStatus.CLOSED))
                .criticalCount(0L)
                .highCount(0L)
                .build();
        }
    }

    /* --- Private helpers ------------------------------------ */

    private SupportTicket findAndVerify(Long id) {
        SupportTicket ticket = ticketRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Support Ticket", id));
        if (!tenant.isSystemAdmin()) {
            Long studioId = tenant.studioId();
            if (!ticket.getStudio().getId().equals(studioId)) {
                throw new SecurityException("Access denied to ticket from another studio");
            }
        }
        return ticket;
    }

    private String generateTicketNumber() {
        long count = ticketRepository.count() + 1;
        return "TKT-" + String.format("%06d", count);
    }

    private void notifySystemAdminsNewTicket(SupportTicket ticket) {
        try {
            List<User> systemAdmins = userRepository.findAll().stream()
                .filter(u -> u.getRoles().stream()
                    .anyMatch(r -> r.getName() == Role.RoleName.ROLE_SYSTEM_ADMIN))
                .collect(Collectors.toList());
            for (User admin : systemAdmins) {
                notifyUser(admin,
                    "[" + ticket.getPriority() + "] New Ticket: " + ticket.getTicketNumber(),
                    ticket.getSubject(), ticket.getId());
            }
        } catch (Exception ignored) {}
    }

    private void notifyUser(User user, String title, String message, Long ticketId) {
        try {
            notificationRepository.save(Notification.builder()
                .user(user)
                .title(title)
                .message(message)
                .type(Notification.NotificationType.SUPPORT_TICKET)
                .referenceId(ticketId)
                .referenceType("SUPPORT_TICKET")
                .build());
        } catch (Exception ignored) {}
    }

    private SupportTicketDto.SummaryResponse toSummary(SupportTicket t) {
        SupportTicketDto.SummaryResponse r = new SupportTicketDto.SummaryResponse();
        r.setId(t.getId());
        r.setTicketNumber(t.getTicketNumber());
        r.setStudioId(t.getStudio().getId());
        r.setStudioName(t.getStudioName());
        r.setCreatedByName(t.getCreatedBy().getFullName());
        r.setSubject(t.getSubject());
        r.setCategory(t.getCategory());
        r.setPriority(t.getPriority());
        r.setStatus(t.getStatus());
        r.setAssignedToName(t.getAssignedTo() != null ? t.getAssignedTo().getFullName() : null);
        r.setReplyCount((int) replyRepository.countByTicketId(t.getId()));
        r.setCreatedAt(t.getCreatedAt());
        r.setUpdatedAt(t.getUpdatedAt());
        return r;
    }

    private SupportTicketDto.Response toResponse(SupportTicket t) {
        SupportTicketDto.Response r = new SupportTicketDto.Response();
        r.setId(t.getId());
        r.setTicketNumber(t.getTicketNumber());
        r.setStudioId(t.getStudio().getId());
        r.setStudioName(t.getStudioName());
        r.setCreatedById(t.getCreatedBy().getId());
        r.setCreatedByName(t.getCreatedBy().getFullName());
        r.setCreatedByUsername(t.getCreatedBy().getUsername());
        r.setSubject(t.getSubject());
        r.setDescription(t.getDescription());
        r.setCategory(t.getCategory());
        r.setPriority(t.getPriority());
        r.setStatus(t.getStatus());
        if (t.getAssignedTo() != null) {
            r.setAssignedToId(t.getAssignedTo().getId());
            r.setAssignedToName(t.getAssignedTo().getFullName());
        }
        r.setFirstResponseAt(t.getFirstResponseAt());
        r.setResolvedAt(t.getResolvedAt());
        r.setClosedAt(t.getClosedAt());
        r.setCreatedAt(t.getCreatedAt());
        r.setUpdatedAt(t.getUpdatedAt());

        List<TicketReply> replies = replyRepository.findByTicketIdOrderByCreatedAtAsc(t.getId());
        r.setReplies(replies.stream().map(reply -> {
            boolean isAdmin = reply.getRepliedBy().getRoles().stream()
                .anyMatch(role -> role.getName() == Role.RoleName.ROLE_SYSTEM_ADMIN);
            return toReplyResponse(reply, isAdmin);
        }).collect(Collectors.toList()));
        r.setReplyCount(r.getReplies().size());
        return r;
    }

    // --- Attachments -------------------------------------------

    public SupportTicketDto.AttachmentResponse uploadAttachment(Long ticketId, Long replyId, MultipartFile file) {
        SupportTicket ticket = findAndVerify(ticketId);
        TicketReply reply = null;
        if (replyId != null) {
            reply = replyRepository.findById(replyId)
                .orElseThrow(() -> new ResourceNotFoundException("Reply", replyId));
        }

        String originalName = file.getOriginalFilename() != null ? file.getOriginalFilename() : "file";
        String ext = originalName.contains(".") ? originalName.substring(originalName.lastIndexOf('.')) : "";
        String storedName = UUID.randomUUID().toString() + ext;
        Path dir = Paths.get(basePath, "ticket-attachments", String.valueOf(ticketId));

        try {
            Files.createDirectories(dir);
            Files.copy(file.getInputStream(), dir.resolve(storedName), StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException e) {
            throw new RuntimeException("Failed to store attachment: " + e.getMessage(), e);
        }

        String relPath = "ticket-attachments/" + ticketId + "/" + storedName;

        TicketAttachment attachment = TicketAttachment.builder()
            .ticket(ticket)
            .reply(reply)
            .fileName(originalName)
            .filePath(relPath)
            .fileSize(file.getSize())
            .contentType(file.getContentType())
            .uploadedBy(tenant.currentUser())
            .build();

        return toAttachmentResponse(attachmentRepository.save(attachment));
    }

    // --- Private helpers ---------------------------------------

    private SupportTicketDto.ReplyResponse toReplyResponse(TicketReply reply, boolean isAdmin) {
        SupportTicketDto.ReplyResponse r = new SupportTicketDto.ReplyResponse();
        r.setId(reply.getId());
        r.setRepliedById(reply.getRepliedBy().getId());
        r.setRepliedByName(reply.getRepliedBy().getFullName());
        r.setRepliedByUsername(reply.getRepliedBy().getUsername());
        r.setSystemAdmin(isAdmin);
        r.setMessage(reply.getMessage());
        r.setInternal(reply.isInternal());
        r.setCreatedAt(reply.getCreatedAt());
        r.setAttachments(
            attachmentRepository.findByReplyId(reply.getId()).stream()
                .map(this::toAttachmentResponse)
                .collect(Collectors.toList())
        );
        return r;
    }

    private SupportTicketDto.AttachmentResponse toAttachmentResponse(TicketAttachment a) {
        SupportTicketDto.AttachmentResponse r = new SupportTicketDto.AttachmentResponse();
        r.setId(a.getId());
        r.setFileName(a.getFileName());
        r.setFileUrl("/api/files/" + a.getFilePath());
        r.setFileSize(a.getFileSize());
        r.setContentType(a.getContentType());
        String ct = a.getContentType() != null ? a.getContentType() : "";
        r.setImage(ct.startsWith("image/"));
        r.setVideo(ct.startsWith("video/"));
        r.setUploadedAt(a.getUploadedAt());
        return r;
    }
}
