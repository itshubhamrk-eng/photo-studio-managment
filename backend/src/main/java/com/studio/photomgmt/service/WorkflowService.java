package com.studio.photomgmt.service;

import com.studio.photomgmt.dto.WorkflowDto;
import com.studio.photomgmt.entity.*;
import com.studio.photomgmt.entity.Order.OrderStatus;
import com.studio.photomgmt.entity.WorkflowStatus.WorkflowStage;
import com.studio.photomgmt.exception.BusinessException;
import com.studio.photomgmt.exception.ResourceNotFoundException;
import com.studio.photomgmt.repository.*;
import com.studio.photomgmt.security.TenantContext;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.*;

/**
 * The single place that moves a booking. {@code WorkflowStatus.currentStage} and {@code Order.status}
 * are only ever changed together, here, so the two can't disagree.
 */
@Service
@RequiredArgsConstructor
@Transactional
public class WorkflowService {

    private static final int DELIVERED_DAYS = 30;
    private static final String CUSTOMER = "Customer";

    private final WorkflowStatusRepository workflowStatusRepository;
    private final WorkflowNoteRepository   workflowNoteRepository;
    private final PaymentRepository        paymentRepository;
    private final AlbumRepository          albumRepository;
    private final UserRepository           userRepository;
    private final TenantContext            tenant;

    // ───────────────────────── Reading ─────────────────────────

    @Transactional(readOnly = true)
    public WorkflowDto.Response getByOrder(Long orderId) {
        WorkflowDto.Response r = toResponse(fetchAndEnforce(orderId));
        if (tenant.isClient()) {
            // Customers follow progress only; planning and remarks are internal to the studio.
            r.setNotes(List.of());
            r.setWarnings(List.of());
            r.setTask(null);
            r.setOwnerId(null);
            r.setOwnerName(null);
            r.setDueDate(null);
            r.setDaysLate(0);
            r.setBackupConfirmedBy(null);
        }
        return r;
    }

    @Transactional(readOnly = true)
    public WorkflowDto.TaskList getTasks(boolean mineOnly) {
        boolean wholeStudio = tenant.canManageWork() && !mineOnly;
        Long studioId = tenant.resolveStudio(null);
        Long me = tenant.currentUser().getId();

        List<WorkflowStatus> open = workflowStatusRepository.findOpenWork(studioId);
        Map<Long, BigDecimal> paid = paidByOrder(open);
        Map<Long, User> admins = new HashMap<>();

        WorkflowDto.TaskList list = new WorkflowDto.TaskList();
        list.setWholeStudio(wholeStudio);
        list.setOpen(open.stream()
            .map(ws -> fillTask(new WorkflowDto.Task(), ws, paid.getOrDefault(ws.getOrder().getId(), BigDecimal.ZERO), admins))
            .filter(t -> wholeStudio || me.equals(t.getOwnerId()))
            .sorted(Comparator.comparing(WorkflowDto.Task::getDueDate).thenComparing(WorkflowDto.Task::getOrderId))
            .toList());
        list.setDelivered(!wholeStudio ? List.of()
            : workflowStatusRepository.findDeliveredSince(studioId, LocalDateTime.now().minusDays(DELIVERED_DAYS)).stream()
                .map(ws -> fillTask(new WorkflowDto.Task(), ws, BigDecimal.ZERO, admins))
                .toList());
        return list;
    }

    @Transactional(readOnly = true)
    public List<WorkflowDto.TeamMember> getTeam() {
        Long studioId = tenant.resolveStudio(null);
        if (studioId == null) return List.of();
        return userRepository.findByStudio_IdAndEnabledTrueOrderByFullName(studioId).stream()
            .filter(WorkflowService::isStaff)
            .map(u -> {
                WorkflowDto.TeamMember m = new WorkflowDto.TeamMember();
                m.setId(u.getId());
                m.setName(displayName(u));
                m.setRole(u.getRoles().stream().map(r -> r.getName().name().substring("ROLE_".length()))
                    .sorted().findFirst().orElse(null));
                return m;
            }).toList();
    }

    // ───────────────────────── Moving, by staff ─────────────────────────

    public WorkflowDto.Response advanceStage(Long orderId, WorkflowDto.UpdateStageRequest request) {
        WorkflowStatus ws = fetchAndEnforce(orderId);
        requireNotCancelled(ws);
        if (ws.getOrder().getStatus() == OrderStatus.INQUIRY) {
            throw new BusinessException("Confirm this booking first");
        }
        WorkflowStage target = request.getStage();
        if (target != WorkflowRules.next(ws)) {
            throw new BusinessException("Cannot skip workflow stages. Current: "
                + ws.getCurrentStage().getLabel() + ", Requested: " + target.getLabel());
        }

        String note = request.getNote();
        if (target == WorkflowStage.PHOTOS_COPIED) {
            if (!request.isBackupConfirmed() && ws.getBackupConfirmedAt() == null) {
                throw new BusinessException("Confirm that two copies of the photos exist. Do not format any card before that.");
            }
            markBackup(ws);
        }
        if (target == WorkflowStage.DELIVERED) {
            requireManager("Only the owner or a manager can mark a booking delivered");
            String problem = balanceProblem(ws.getOrder());
            if (problem != null) note = overrideNote(problem, "Delivered before full payment", request.isOverride(), note);
        }

        moveTo(ws, target);
        addNote(ws, target, note, tenant.currentUsername());
        return toResponse(ws);
    }

    public WorkflowDto.Response moveBack(Long orderId, WorkflowDto.UpdateStageRequest request) {
        WorkflowStatus ws = fetchAndEnforce(orderId);
        requireManager("Only the owner or a manager can move a booking back");
        requireNotCancelled(ws);
        WorkflowStage from = ws.getCurrentStage();
        if (request.getStage().getStep() >= from.getStep()) {
            throw new BusinessException("Choose a stage before " + from.getLabel());
        }
        if (isBlank(request.getNote())) throw new BusinessException("Write the reason for moving back");
        moveTo(ws, request.getStage());
        addNote(ws, request.getStage(), "Moved back from " + from.getLabel() + ": " + request.getNote().trim(),
            tenant.currentUsername());
        return toResponse(ws);
    }

    public WorkflowDto.Response confirmBooking(Long orderId, WorkflowDto.ConfirmRequest request) {
        WorkflowStatus ws = fetchAndEnforce(orderId);
        requireManager("Only the owner or a manager can confirm a booking");
        if (ws.getOrder().getStatus() != OrderStatus.INQUIRY) {
            throw new BusinessException("This booking is already confirmed or cancelled");
        }
        String note = request.getNote();
        if (paid(orderId).signum() <= 0) {
            note = overrideNote("No advance payment is recorded for this booking.",
                "Confirmed without advance", request.isOverride(), note);
        }
        moveTo(ws, WorkflowStage.BOOKING_CONFIRMED);
        addNote(ws, WorkflowStage.BOOKING_CONFIRMED, note, tenant.currentUsername());
        return toResponse(ws);
    }

    public WorkflowDto.Response confirmBackup(Long orderId) {
        WorkflowStatus ws = fetchAndEnforce(orderId);
        requireNotCancelled(ws);
        if (ws.getCurrentStage() == WorkflowStage.BOOKING_CONFIRMED) {
            throw new BusinessException("The shoot is not done yet");
        }
        markBackup(ws);
        return toResponse(ws);
    }

    public WorkflowDto.Response updatePlan(Long orderId, WorkflowDto.PlanRequest request) {
        WorkflowStatus ws = fetchAndEnforce(orderId);
        requireManager("Only the owner or a manager can plan work");
        requireNotCancelled(ws);
        if (ws.getCurrentStage() == WorkflowStage.DELIVERED) {
            throw new BusinessException("This booking is already delivered");
        }
        if (request.getOwnerId() != null) {
            User owner = userRepository.findById(request.getOwnerId())
                .filter(u -> ws.getOrder().getStudio().getId().equals(u.getStudioId()) && u.isEnabled() && isStaff(u))
                .orElseThrow(() -> new ResourceNotFoundException("User", request.getOwnerId()));
            ws.setStageOwner(owner);
            // Remembered so later editing steps go to the same person.
            if (hasRole(owner, Role.RoleName.ROLE_EDITOR)) ws.setAssignedEditor(owner);
        }
        if (request.getDueDate() != null) ws.setStageDueDate(request.getDueDate());
        if (request.getAlbumIncluded() != null && request.getAlbumIncluded() != ws.hasAlbum()) {
            if (ws.getCurrentStage().getStep() >= WorkflowStage.ALBUM_DESIGNING.getStep()) {
                throw new BusinessException("Album work has started. Move the booking back to Editing Completed first.");
            }
            ws.setAlbumIncluded(request.getAlbumIncluded());
        }
        return toResponse(ws);
    }

    // ───────────────────────── Moving, by other parts of the app ─────────────────────────

    /** Order status edited directly: the workflow follows, under the same checks. */
    public void changeOrderStatus(Order order, OrderStatus status) {
        if (status == order.getStatus()) return;
        WorkflowStatus ws = workflowStatusRepository.findByOrderId(order.getId()).orElse(null);
        if (ws == null || status == OrderStatus.INQUIRY || status == OrderStatus.CANCELLED) {
            order.setStatus(status);
            return;
        }
        // Several stages share a status; keep the exact stage when it already fits.
        WorkflowStage target = WorkflowRules.statusFor(ws.getCurrentStage()) == status
            ? ws.getCurrentStage() : WorkflowRules.stageFor(status);
        if (target.getStep() < ws.getCurrentStage().getStep()) {
            requireManager("Only the owner or a manager can move a booking back");
        }
        if (target == WorkflowStage.DELIVERED && ws.getCurrentStage() != WorkflowStage.DELIVERED) {
            requireManager("Only the owner or a manager can mark a booking delivered");
            String problem = balanceProblem(order);
            if (problem != null) throw new BusinessException(problem + " Use the Workflow page to deliver anyway.");
        }
        if (target == ws.getCurrentStage()) order.setStatus(status);
        else moveTo(ws, target);
    }

    /** The studio shared previews with the customer. */
    public void onSelectionLinkCreated(Long orderId) {
        activeWorkflow(orderId)
            .filter(ws -> ws.getCurrentStage().getStep() < WorkflowStage.UPLOADED_FOR_SELECTION.getStep())
            .ifPresent(ws -> {
                moveTo(ws, WorkflowStage.UPLOADED_FOR_SELECTION);
                addNote(ws, ws.getCurrentStage(), "Selection link created", tenant.currentUsername());
            });
    }

    public void onSelectionSubmitted(Long orderId, long count) {
        activeWorkflow(orderId).ifPresent(ws -> {
            if (ws.getCurrentStage().getStep() < WorkflowStage.CLIENT_SELECTED_PHOTOS.getStep()) {
                moveTo(ws, WorkflowStage.CLIENT_SELECTED_PHOTOS);
            }
            addNote(ws, ws.getCurrentStage(), "Customer submitted " + count + " photo(s)", CUSTOMER);
        });
    }

    /** Only undoes the submit; once editing has started the studio decides whether to move back. */
    public void onSelectionReopened(Long orderId) {
        activeWorkflow(orderId).ifPresent(ws -> {
            if (ws.getCurrentStage() == WorkflowStage.CLIENT_SELECTED_PHOTOS) {
                moveTo(ws, WorkflowStage.UPLOADED_FOR_SELECTION);
            }
            addNote(ws, ws.getCurrentStage(), "Selection re-opened for changes", tenant.currentUsername());
        });
    }

    public void onAlbumSentForPrinting(Long orderId) {
        activeWorkflow(orderId)
            .filter(ws -> ws.getCurrentStage() == WorkflowStage.ALBUM_DESIGNING)
            .ifPresent(ws -> moveTo(ws, WorkflowStage.PRINTING));
    }

    /**
     * Aligns bookings whose status and stage disagree, keeping whichever is further along,
     * and gives a workflow to bookings that never had one. Returns how many were changed.
     */
    public int repairMismatches() {
        int repaired = 0;
        for (Order order : workflowStatusRepository.findOrdersWithoutWorkflow()) {
            WorkflowStatus ws = WorkflowStatus.builder().order(order)
                .currentStage(WorkflowRules.stageFor(order.getStatus())).build();
            ws.setReachedAt(ws.getCurrentStage(), LocalDateTime.now());
            workflowStatusRepository.save(ws);
            repaired++;
        }
        for (Object[] row : workflowStatusRepository.findStagesAndStatuses()) {
            WorkflowStage stage = (WorkflowStage) row[1];
            OrderStatus status = (OrderStatus) row[2];
            boolean enquiry = status == OrderStatus.INQUIRY && stage == WorkflowStage.BOOKING_CONFIRMED;
            if (enquiry || WorkflowRules.statusFor(stage) == status) continue;

            WorkflowStatus ws = workflowStatusRepository.findById((Long) row[0]).orElseThrow();
            WorkflowStage fromStatus = WorkflowRules.stageFor(status);
            if (fromStatus.getStep() > stage.getStep()) {
                ws.setCurrentStage(fromStatus);
                if (ws.reachedAt(fromStatus) == null) ws.setReachedAt(fromStatus, LocalDateTime.now());
            } else {
                ws.getOrder().setStatus(WorkflowRules.statusFor(stage));
            }
            repaired++;
        }
        return repaired;
    }

    // ───────────────────────── Helpers ─────────────────────────

    private void moveTo(WorkflowStatus ws, WorkflowStage target) {
        WorkflowStage from = ws.getCurrentStage();
        for (WorkflowStage s : WorkflowStage.values()) {
            if (s.getStep() > target.getStep()) ws.setReachedAt(s, null);
        }
        if (target.getStep() < WorkflowStage.PHOTOS_COPIED.getStep() && target.getStep() < from.getStep()) {
            ws.setBackupConfirmedAt(null);
            ws.setBackupConfirmedBy(null);
        }
        ws.setCurrentStage(target);
        ws.setReachedAt(target, LocalDateTime.now());
        ws.setStageOwner(null);
        ws.setStageDueDate(null);
        ws.getOrder().setStatus(WorkflowRules.statusFor(target));
        syncAlbum(ws, target);
    }

    /** Creates the album record when designing starts and keeps its status from lagging behind. */
    private void syncAlbum(WorkflowStatus ws, WorkflowStage stage) {
        if (stage.getStep() < WorkflowStage.ALBUM_DESIGNING.getStep()) return;
        Album album = albumRepository.findByOrderId(ws.getOrder().getId()).orElse(null);
        if (album == null) {
            if (stage == WorkflowStage.DELIVERED) return;
            album = Album.builder().order(ws.getOrder()).status(Album.AlbumStatus.PENDING)
                .createdBy(tenant.currentUsername()).build();
        }
        if (stage == WorkflowStage.PRINTING && album.getStatus().compareTo(Album.AlbumStatus.SENT_FOR_PRINTING) < 0) {
            album.setStatus(Album.AlbumStatus.SENT_FOR_PRINTING);
            if (album.getSentForPrintingDate() == null) album.setSentForPrintingDate(LocalDate.now());
        }
        if (stage == WorkflowStage.DELIVERED && ws.hasAlbum()) {
            album.setStatus(Album.AlbumStatus.DELIVERED);
            if (album.getActualDeliveryDate() == null) album.setActualDeliveryDate(LocalDate.now());
        }
        albumRepository.save(album);
    }

    private void markBackup(WorkflowStatus ws) {
        if (ws.getBackupConfirmedAt() != null) return;
        ws.setBackupConfirmedAt(LocalDateTime.now());
        ws.setBackupConfirmedBy(tenant.currentUsername());
    }

    private void addNote(WorkflowStatus ws, WorkflowStage stage, String text, String by) {
        if (isBlank(text)) return;
        workflowNoteRepository.save(WorkflowNote.builder()
            .workflowStatus(ws).stage(stage).note(text.trim()).createdBy(by).build());
    }

    /** Lets the owner past a failed check when they give a reason; returns the note to keep. */
    private String overrideNote(String problem, String label, boolean override, String reason) {
        if (!override) throw new BusinessException(problem);
        if (!tenant.isSystemAdmin() && !tenant.isStudioAdmin()) {
            throw new BusinessException(problem + " Only the studio owner can allow this.");
        }
        if (isBlank(reason)) throw new BusinessException("Write the reason for allowing this");
        return label + ": " + reason.trim();
    }

    /** Why the booking can't be delivered yet, or null when fully paid. */
    private String balanceProblem(Order order) {
        if (!hasPrice(order)) return "No price is set for this booking, so the balance can't be checked.";
        BigDecimal balance = order.getTotalAmount().subtract(paid(order.getId()));
        return balance.signum() > 0
            ? "Balance of ₹" + balance.stripTrailingZeros().toPlainString() + " is not paid yet." : null;
    }

    private BigDecimal paid(Long orderId) {
        BigDecimal paid = paymentRepository.sumPaidAmountByOrder(orderId);
        return paid != null ? paid : BigDecimal.ZERO;
    }

    private Map<Long, BigDecimal> paidByOrder(List<WorkflowStatus> list) {
        Map<Long, BigDecimal> paid = new HashMap<>();
        if (list.isEmpty()) return paid;
        for (Object[] row : paymentRepository.sumPaidByOrders(list.stream().map(w -> w.getOrder().getId()).toList())) {
            paid.put((Long) row[0], (BigDecimal) row[1]);
        }
        return paid;
    }

    private static boolean hasPrice(Order order) {
        return order.getTotalAmount() != null && order.getTotalAmount().signum() > 0;
    }

    private void requireManager(String message) {
        if (!tenant.canManageWork()) throw new SecurityException(message);
    }

    private static void requireNotCancelled(WorkflowStatus ws) {
        if (ws.getOrder().getStatus() == OrderStatus.CANCELLED) {
            throw new BusinessException("This booking is cancelled");
        }
    }

    private Optional<WorkflowStatus> activeWorkflow(Long orderId) {
        return workflowStatusRepository.findByOrderId(orderId)
            .filter(ws -> ws.getOrder().getStatus() != OrderStatus.CANCELLED
                && ws.getOrder().getStatus() != OrderStatus.INQUIRY
                && ws.getCurrentStage() != WorkflowStage.DELIVERED);
    }

    /** Fetches workflow by orderId and enforces studio ownership. */
    private WorkflowStatus fetchAndEnforce(Long orderId) {
        WorkflowStatus ws = workflowStatusRepository.findByOrderId(orderId)
            .orElseThrow(() -> new ResourceNotFoundException("Workflow for order", orderId));
        if (!tenant.isSystemAdmin()) {
            Long studioId = tenant.studioId();
            if (studioId != null && !studioId.equals(ws.getOrder().getStudio().getId())) {
                throw new SecurityException("Access denied to workflow from another studio");
            }
        }
        return ws;
    }

    /** Assigned person if still active, else the usual person for the stage, else the studio admin. */
    private User ownerOf(WorkflowStatus ws, Map<Long, User> admins) {
        if (isActive(ws.getStageOwner())) return ws.getStageOwner();
        Order order = ws.getOrder();
        User usual = switch (ws.getCurrentStage()) {
            case BOOKING_CONFIRMED, SHOOT_COMPLETED ->
                order.getStatus() == OrderStatus.INQUIRY || order.getPhotographers() == null ? null
                    : order.getPhotographers().stream().filter(WorkflowService::isActive).findFirst().orElse(null);
            case PHOTOS_COPIED, CLIENT_SELECTED_PHOTOS, SENT_FOR_EDITING -> ws.getAssignedEditor();
            default -> null;
        };
        if (isActive(usual)) return usual;
        return admins.computeIfAbsent(order.getStudio().getId(), id ->
            userRepository.findStudioAdminUsers(id).stream().filter(WorkflowService::isActive).findFirst().orElse(null));
    }

    private List<String> warnings(WorkflowStatus ws, BigDecimal paid) {
        List<String> warnings = new ArrayList<>();
        Order order = ws.getOrder();
        WorkflowStage stage = ws.getCurrentStage();
        if (stage == WorkflowStage.DELIVERED || order.getStatus() == OrderStatus.CANCELLED) return warnings;

        if (stage.getStep() >= WorkflowStage.PHOTOS_COPIED.getStep() && ws.getBackupConfirmedAt() == null) {
            warnings.add("Two copies of the photos not confirmed");
        }
        if (stage == WorkflowStage.BOOKING_CONFIRMED && order.getStatus() != OrderStatus.INQUIRY
                && ws.getStageOwner() == null
                && (order.getPhotographers() == null || order.getPhotographers().isEmpty())
                && !order.getEventDate().isAfter(LocalDate.now().plusDays(WorkflowRules.CREW_CHECK_DAYS))) {
            warnings.add("No photographer assigned");
        }
        if (tenant.canSeeFinance()) {
            if (!hasPrice(order)) {
                warnings.add("No price set for this booking");
            } else if (paid.compareTo(WorkflowRules.expectedPaid(ws, order.getTotalAmount())) < 0) {
                warnings.add(stage == WorkflowStage.BOOKING_CONFIRMED
                    ? "Advance is less than 30%" : "Less than 70% paid after the shoot");
            }
        }
        return warnings;
    }

    private <T extends WorkflowDto.Task> T fillTask(T t, WorkflowStatus ws, BigDecimal paid, Map<Long, User> admins) {
        Order order = ws.getOrder();
        t.setOrderId(order.getId());
        t.setOrderNumber(order.getOrderNumber());
        t.setOrderStatus(order.getStatus());
        t.setClientName(order.getClient().getName());
        t.setEventType(order.getEventType());
        t.setEventDate(order.getEventDate());
        t.setCurrentStage(ws.getCurrentStage());
        t.setCurrentStageLabel(order.getStatus() == OrderStatus.INQUIRY ? "Enquiry" : ws.getCurrentStage().getLabel());
        t.setDeliveredAt(ws.getDeliveredAt());
        t.setWarnings(warnings(ws, paid));

        if (ws.getCurrentStage() != WorkflowStage.DELIVERED && order.getStatus() != OrderStatus.CANCELLED) {
            t.setTask(WorkflowRules.task(ws));
            t.setNextStage(order.getStatus() == OrderStatus.INQUIRY ? WorkflowStage.BOOKING_CONFIRMED : WorkflowRules.next(ws));
            User owner = ownerOf(ws, admins);
            if (owner != null) {
                t.setOwnerId(owner.getId());
                t.setOwnerName(displayName(owner));
            }
            LocalDate due = ws.getStageDueDate() != null ? ws.getStageDueDate() : WorkflowRules.defaultDue(ws);
            t.setDueDate(due);
            t.setDaysLate(Math.max(0, ChronoUnit.DAYS.between(due, LocalDate.now())));
        }
        return t;
    }

    private WorkflowDto.Response toResponse(WorkflowStatus ws) {
        Order order = ws.getOrder();
        BigDecimal paid = paid(order.getId());
        WorkflowDto.Response r = fillTask(new WorkflowDto.Response(), ws, paid, new HashMap<>());
        r.setId(ws.getId());
        r.setCurrentStep(ws.getCurrentStage().getStep());
        r.setShootCompletedAt(ws.getShootCompletedAt());
        r.setPhotosCopiedAt(ws.getPhotosCopiedAt());
        r.setUploadedForSelectionAt(ws.getUploadedForSelectionAt());
        r.setClientSelectedAt(ws.getClientSelectedAt());
        r.setSentForEditingAt(ws.getSentForEditingAt());
        r.setEditingCompletedAt(ws.getEditingCompletedAt());
        r.setAlbumDesigningAt(ws.getAlbumDesigningAt());
        r.setPrintingAt(ws.getPrintingAt());
        r.setAlbumIncluded(ws.hasAlbum());
        r.setBackupConfirmedAt(ws.getBackupConfirmedAt());
        r.setBackupConfirmedBy(ws.getBackupConfirmedBy());
        if (ws.getAssignedEditor() != null) r.setAssignedEditorName(ws.getAssignedEditor().getFullName());

        if (tenant.canSeeFinance()) {
            r.setTotalAmount(order.getTotalAmount());
            r.setPaidAmount(paid);
            if (hasPrice(order)) r.setBalanceAmount(order.getTotalAmount().subtract(paid));
        }

        r.setNotes(workflowNoteRepository.findByWorkflowStatusIdOrderByIdDesc(ws.getId()).stream().map(n -> {
            WorkflowDto.NoteResponse nr = new WorkflowDto.NoteResponse();
            nr.setId(n.getId());
            nr.setStage(n.getStage());
            nr.setNote(n.getNote());
            nr.setCreatedBy(n.getCreatedBy());
            nr.setCreatedAt(n.getCreatedAt());
            return nr;
        }).toList());
        return r;
    }

    private static boolean isActive(User user) {
        return user != null && user.isEnabled();
    }

    private static boolean hasRole(User user, Role.RoleName role) {
        return user.getRoles().stream().anyMatch(r -> r.getName() == role);
    }

    private static boolean isStaff(User user) {
        return !user.getRoles().isEmpty() && !hasRole(user, Role.RoleName.ROLE_CLIENT);
    }

    private static String displayName(User user) {
        return isBlank(user.getFullName()) ? user.getUsername() : user.getFullName();
    }

    private static boolean isBlank(String s) {
        return s == null || s.isBlank();
    }
}
