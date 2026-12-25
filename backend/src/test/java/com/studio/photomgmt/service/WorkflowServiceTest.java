package com.studio.photomgmt.service;

import com.studio.photomgmt.dto.OrderDto;
import com.studio.photomgmt.dto.PhotoSelectionDto;
import com.studio.photomgmt.dto.WorkflowDto;
import com.studio.photomgmt.entity.*;
import com.studio.photomgmt.entity.Order.OrderStatus;
import com.studio.photomgmt.entity.WorkflowStatus.WorkflowStage;
import com.studio.photomgmt.exception.BusinessException;
import com.studio.photomgmt.exception.ResourceNotFoundException;
import com.studio.photomgmt.repository.*;
import com.studio.photomgmt.security.JwtTokenProvider;
import com.studio.photomgmt.security.TenantContext;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.boot.test.autoconfigure.orm.jpa.TestEntityManager;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;

import static com.studio.photomgmt.entity.WorkflowStatus.WorkflowStage.*;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;

@DataJpaTest(properties = "spring.jpa.properties.hibernate.dialect=org.hibernate.dialect.H2Dialect")
@Import({WorkflowService.class, OrderService.class, OrderNumberGenerator.class, PhotoSelectionService.class, AlbumService.class})
class WorkflowServiceTest {

    @Autowired WorkflowService workflow;
    @Autowired OrderService orderService;
    @Autowired PhotoSelectionService selection;
    @Autowired AlbumRepository albums;
    @Autowired WorkflowStatusRepository workflows;
    @Autowired TestEntityManager em;
    @MockBean TenantContext tenant;
    @MockBean JwtTokenProvider jwt;

    Studio studio;
    Client client;
    User owner, photographer, editor;

    @BeforeEach
    void setUp() {
        studio = em.persist(Studio.builder().studioName("S").ownerName("O").email("s@example.com").mobile("9000000000").build());
        client = em.persist(Client.builder().studio(studio).name("Priya").mobile("9000000001").build());
        owner = user("owner", Role.RoleName.ROLE_STUDIO_ADMIN, studio);
        photographer = user("photo", Role.RoleName.ROLE_PHOTOGRAPHER, studio);
        editor = user("edit", Role.RoleName.ROLE_EDITOR, studio);
        actAsOwner();
    }

    // ── One source of truth ──

    @Test
    void everyStepKeepsBookingStatusInStep() {
        Order o = booking("100000", "100000");
        OrderStatus[] expected = {
            OrderStatus.SHOOT_COMPLETED, OrderStatus.SHOOT_COMPLETED, OrderStatus.SELECTION_PENDING,
            OrderStatus.EDITING, OrderStatus.EDITING, OrderStatus.EDITING,
            OrderStatus.ALBUM_DESIGNING, OrderStatus.PRINTING, OrderStatus.DELIVERED};
        for (int i = 0; i < expected.length; i++) {
            WorkflowDto.Response r = advance(o, WorkflowStage.values()[i + 1]);
            assertThat(r.getCurrentStage()).isEqualTo(WorkflowStage.values()[i + 1]);
            assertThat(o.getStatus()).isEqualTo(expected[i]);
        }
        Album album = albums.findByOrderId(o.getId()).orElseThrow();
        assertThat(album.getStatus()).isEqualTo(Album.AlbumStatus.DELIVERED);
        assertThat(workflow.getByOrder(o.getId()).getTask()).isNull();
    }

    @Test
    void editingTheBookingStatusMovesTheWorkflow() {
        Order o = booking("100000", "100000");
        OrderDto.UpdateRequest req = new OrderDto.UpdateRequest();
        req.setStatus(OrderStatus.ALBUM_DESIGNING);
        orderService.update(o.getId(), req);
        assertThat(ws(o).getCurrentStage()).isEqualTo(ALBUM_DESIGNING);
        assertThat(albums.findByOrderId(o.getId())).isPresent();
    }

    @Test
    void savingABookingWithItsCurrentStatusDoesNotRewindTheStage() {
        Order o = at(booking("100000", "100000"), EDITING_COMPLETED);
        OrderDto.UpdateRequest req = new OrderDto.UpdateRequest();
        req.setStatus(OrderStatus.EDITING);
        orderService.update(o.getId(), req);
        assertThat(ws(o).getCurrentStage()).isEqualTo(EDITING_COMPLETED);
    }

    @Test
    void repairKeepsWhicheverSideIsFurtherAlongAndThenDoesNothing() {
        Order stageAhead = booking("1000", "0");
        ws(stageAhead).setCurrentStage(CLIENT_SELECTED_PHOTOS);
        Order statusAhead = booking("1000", "0");
        statusAhead.setStatus(OrderStatus.PRINTING);
        Order enquiry = booking("1000", "0");
        enquiry.setStatus(OrderStatus.INQUIRY);
        Order without = em.persist(order(OrderStatus.EDITING, "1000"));
        em.flush();

        assertThat(workflow.repairMismatches()).isEqualTo(3);
        assertThat(stageAhead.getStatus()).isEqualTo(OrderStatus.EDITING);
        assertThat(ws(stageAhead).getCurrentStage()).isEqualTo(CLIENT_SELECTED_PHOTOS);
        assertThat(ws(statusAhead).getCurrentStage()).isEqualTo(PRINTING);
        assertThat(ws(without).getCurrentStage()).isEqualTo(SENT_FOR_EDITING);
        assertThat(enquiry.getStatus()).isEqualTo(OrderStatus.INQUIRY);
        em.flush();
        assertThat(workflow.repairMismatches()).isZero();
    }

    // ── Checks ──

    @Test
    void photosCopiedNeedsTwoCopies() {
        Order o = at(booking("1000", "1000"), SHOOT_COMPLETED);
        assertThatThrownBy(() -> workflow.advanceStage(o.getId(), move(PHOTOS_COPIED)))
            .isInstanceOf(BusinessException.class).hasMessageContaining("two copies");
        assertThat(ws(o).getCurrentStage()).isEqualTo(SHOOT_COMPLETED);
        assertThat(advance(o, PHOTOS_COPIED).getBackupConfirmedBy()).isEqualTo("owner");
    }

    @Test
    void deliveryIsBlockedUntilTheBalanceIsPaid() {
        Order o = at(booking("1000", "700"), PRINTING);
        assertThatThrownBy(() -> workflow.advanceStage(o.getId(), move(DELIVERED)))
            .isInstanceOf(BusinessException.class).hasMessageContaining("₹300");
        // A payment that is only due does not count.
        pay(o, "300", Payment.PaymentStatus.PENDING);
        assertThatThrownBy(() -> workflow.advanceStage(o.getId(), move(DELIVERED))).isInstanceOf(BusinessException.class);
        pay(o, "300", Payment.PaymentStatus.PAID);
        assertThat(advance(o, DELIVERED).getOrderStatus()).isEqualTo(OrderStatus.DELIVERED);
    }

    @Test
    void deliveryThroughBookingStatusHasTheSameCheck() {
        Order o = at(booking("1000", "700"), PRINTING);
        OrderDto.UpdateRequest req = new OrderDto.UpdateRequest();
        req.setStatus(OrderStatus.DELIVERED);
        assertThatThrownBy(() -> orderService.update(o.getId(), req)).isInstanceOf(BusinessException.class);
        assertThat(o.getStatus()).isEqualTo(OrderStatus.PRINTING);
    }

    @Test
    void onlyTheOwnerCanDeliverUnpaidAndMustSayWhy() {
        Order o = at(booking(null, "0"), PRINTING);
        WorkflowDto.UpdateStageRequest req = move(DELIVERED);
        req.setOverride(true);
        assertThatThrownBy(() -> workflow.advanceStage(o.getId(), req)).hasMessageContaining("reason");
        req.setNote("Family friend");

        when(tenant.isStudioAdmin()).thenReturn(false); // a manager
        assertThatThrownBy(() -> workflow.advanceStage(o.getId(), req)).hasMessageContaining("Only the studio owner");
        actAsOwner();
        WorkflowDto.Response r = workflow.advanceStage(o.getId(), req);
        assertThat(r.getCurrentStage()).isEqualTo(DELIVERED);
        assertThat(r.getNotes().get(0).getNote()).isEqualTo("Delivered before full payment: Family friend");
    }

    @Test
    void staffCannotDeliverOrMoveBackOrPlan() {
        Order o = at(booking("1000", "1000"), PRINTING);
        actAs(photographer);
        assertThatThrownBy(() -> workflow.advanceStage(o.getId(), move(DELIVERED))).isInstanceOf(SecurityException.class);
        assertThatThrownBy(() -> workflow.moveBack(o.getId(), move(SHOOT_COMPLETED))).isInstanceOf(SecurityException.class);
        assertThatThrownBy(() -> workflow.updatePlan(o.getId(), new WorkflowDto.PlanRequest())).isInstanceOf(SecurityException.class);
        OrderDto.UpdateRequest req = new OrderDto.UpdateRequest();
        req.setStatus(OrderStatus.CONFIRMED);
        assertThatThrownBy(() -> orderService.update(o.getId(), req)).isInstanceOf(SecurityException.class);
    }

    @Test
    void enquiryNeedsAdvanceBeforeItBecomesABooking() {
        Order o = booking("1000", "0");
        o.setStatus(OrderStatus.INQUIRY);
        assertThat(workflow.getByOrder(o.getId()).getTask()).contains("advance");
        assertThatThrownBy(() -> workflow.advanceStage(o.getId(), move(SHOOT_COMPLETED))).hasMessageContaining("Confirm");
        assertThatThrownBy(() -> workflow.confirmBooking(o.getId(), new WorkflowDto.ConfirmRequest())).hasMessageContaining("advance");
        pay(o, "300", Payment.PaymentStatus.PAID);
        WorkflowDto.Response r = workflow.confirmBooking(o.getId(), new WorkflowDto.ConfirmRequest());
        assertThat(r.getOrderStatus()).isEqualTo(OrderStatus.CONFIRMED);
        assertThat(r.getTask()).isEqualTo("Do the shoot");
    }

    @Test
    void stagesCannotBeSkippedAndCancelledBookingsDoNotMove() {
        Order o = booking("1000", "1000");
        assertThatThrownBy(() -> workflow.advanceStage(o.getId(), move(SENT_FOR_EDITING))).isInstanceOf(BusinessException.class);
        o.setStatus(OrderStatus.CANCELLED);
        assertThatThrownBy(() -> workflow.advanceStage(o.getId(), move(SHOOT_COMPLETED))).hasMessageContaining("cancelled");
    }

    @Test
    void withoutAnAlbumEditingLeadsStraightToDelivery() {
        Order o = at(booking("1000", "1000"), EDITING_COMPLETED);
        WorkflowDto.PlanRequest plan = new WorkflowDto.PlanRequest();
        plan.setAlbumIncluded(false);
        assertThat(workflow.updatePlan(o.getId(), plan).getNextStage()).isEqualTo(DELIVERED);
        assertThatThrownBy(() -> workflow.advanceStage(o.getId(), move(ALBUM_DESIGNING))).isInstanceOf(BusinessException.class);
        advance(o, DELIVERED);
        assertThat(albums.findByOrderId(o.getId())).isEmpty();
    }

    @Test
    void movingBackNeedsAReasonAndClearsWhatWasUndone() {
        Order o = at(booking("1000", "1000"), SENT_FOR_EDITING);
        assertThatThrownBy(() -> workflow.moveBack(o.getId(), move(SHOOT_COMPLETED))).hasMessageContaining("reason");
        WorkflowDto.UpdateStageRequest req = move(SHOOT_COMPLETED);
        req.setNote("Card had more photos");
        WorkflowDto.Response r = workflow.moveBack(o.getId(), req);
        assertThat(r.getOrderStatus()).isEqualTo(OrderStatus.SHOOT_COMPLETED);
        assertThat(r.getSentForEditingAt()).isNull();
        assertThat(r.getBackupConfirmedAt()).isNull();
        assertThat(r.getNotes().get(0).getNote()).contains("Moved back from Sent for Editing", "Card had more photos");
    }

    // ── Customer selection ──

    @Test
    void selectionLinkSubmitAndReopenMoveTheBooking() {
        Order o = at(booking("1000", "1000"), PHOTOS_COPIED);
        em.persist(Photo.builder().order(o).fileName("a.jpg").filePath("a.jpg").photoType(Photo.PhotoType.PREVIEW)
            .selectedByClient(true).selectionOrder(1).build());
        PhotoSelectionDto.SessionResponse link = selection.create(o.getId(), null);
        assertThat(ws(o).getCurrentStage()).isEqualTo(UPLOADED_FOR_SELECTION);

        PhotoSelectionSession session = em.getEntityManager()
            .createQuery("SELECT s FROM PhotoSelectionSession s", PhotoSelectionSession.class).getSingleResult();
        when(jwt.parsePhotoSelectionToken(anyString())).thenReturn(new long[]{session.getId(), session.getTokenVersion()});
        selection.clientSubmit(link.getAccessKey(), "token");
        assertThat(ws(o).getCurrentStage()).isEqualTo(CLIENT_SELECTED_PHOTOS);
        assertThat(o.getStatus()).isEqualTo(OrderStatus.EDITING);

        selection.unlock(o.getId());
        assertThat(ws(o).getCurrentStage()).isEqualTo(UPLOADED_FOR_SELECTION);

        at(o, SENT_FOR_EDITING);
        workflow.onSelectionReopened(o.getId());
        assertThat(ws(o).getCurrentStage()).isEqualTo(SENT_FOR_EDITING);
    }

    @Test
    void linkWithoutPhotosDoesNotMoveTheBooking() {
        Order o = booking("1000", "1000");
        selection.create(o.getId(), null);
        assertThat(ws(o).getCurrentStage()).isEqualTo(BOOKING_CONFIRMED);
    }

    // ── Who and when ──

    @Test
    void lateWorkIsListedFirstWithOwnerAndDays() {
        Order late = booking("1000", "1000");
        late.setEventDate(LocalDate.now().minusDays(2));
        late.setPhotographers(List.of(photographer));
        Order future = booking("1000", "1000");
        future.setEventDate(LocalDate.now().plusDays(20));
        em.flush();

        List<WorkflowDto.Task> all = workflow.getTasks(false).getOpen();
        assertThat(all).extracting(WorkflowDto.Task::getOrderId).containsExactly(late.getId(), future.getId());
        assertThat(all.get(0).getDaysLate()).isEqualTo(2);
        assertThat(all.get(0).getOwnerName()).isEqualTo("photo");
        assertThat(all.get(1).getDaysLate()).isZero();
        assertThat(all.get(1).getOwnerName()).isEqualTo("owner");
    }

    @Test
    void staffSeeOnlyTheirOwnTasksAndNoMoney() {
        Order mine = booking("1000", "0");
        mine.setPhotographers(List.of(photographer));
        booking("1000", "0");
        em.flush();
        assertThat(workflow.getTasks(false).getOpen()).hasSize(2)
            .allSatisfy(t -> assertThat(t.getWarnings()).contains("Advance is less than 30%"));

        actAs(photographer);
        WorkflowDto.TaskList list = workflow.getTasks(false);
        assertThat(list.isWholeStudio()).isFalse();
        assertThat(list.getOpen()).extracting(WorkflowDto.Task::getOrderId).containsExactly(mine.getId());
        assertThat(list.getOpen().get(0).getWarnings()).noneMatch(w -> w.contains("%"));
        assertThat(workflow.getByOrder(mine.getId()).getBalanceAmount()).isNull();
    }

    @Test
    void assignedEditorKeepsTheEditingSteps() {
        Order o = at(booking("1000", "1000"), PHOTOS_COPIED);
        WorkflowDto.PlanRequest plan = new WorkflowDto.PlanRequest();
        plan.setOwnerId(editor.getId());
        plan.setDueDate(LocalDate.now().plusDays(5));
        WorkflowDto.Response r = workflow.updatePlan(o.getId(), plan);
        assertThat(r.getOwnerName()).isEqualTo("edit");
        assertThat(r.getDueDate()).isEqualTo(LocalDate.now().plusDays(5));

        assertThat(advance(o, UPLOADED_FOR_SELECTION).getOwnerName()).isEqualTo("owner");
        r = advance(o, CLIENT_SELECTED_PHOTOS);
        assertThat(r.getOwnerName()).isEqualTo("edit");
        assertThat(r.getDueDate()).isEqualTo(LocalDate.now().plusDays(1));

        editor.setEnabled(false);
        assertThat(workflow.getByOrder(o.getId()).getOwnerName()).isEqualTo("owner");
    }

    @Test
    void anotherStudiosWorkIsOutOfReach() {
        Order o = booking("1000", "1000");
        Studio other = em.persist(Studio.builder().studioName("X").ownerName("X").email("x@example.com").mobile("9000000009").build());
        User outsider = user("outsider", Role.RoleName.ROLE_EDITOR, other);
        WorkflowDto.PlanRequest plan = new WorkflowDto.PlanRequest();
        plan.setOwnerId(outsider.getId());
        assertThatThrownBy(() -> workflow.updatePlan(o.getId(), plan)).isInstanceOf(ResourceNotFoundException.class);
        assertThat(workflow.getTeam()).extracting(WorkflowDto.TeamMember::getName).containsExactlyInAnyOrder("owner", "photo", "edit");

        when(tenant.studioId()).thenReturn(other.getId());
        when(tenant.resolveStudio(any())).thenReturn(other.getId());
        assertThat(workflow.getTasks(false).getOpen()).isEmpty();
        assertThatThrownBy(() -> workflow.getByOrder(o.getId())).isInstanceOf(SecurityException.class);
    }

    @Test
    void customersSeeProgressButNotInternalRemarks() {
        Order o = booking("1000", "0");
        WorkflowDto.UpdateStageRequest req = move(SHOOT_COMPLETED);
        req.setNote("Difficult family");
        workflow.advanceStage(o.getId(), req);
        when(tenant.isClient()).thenReturn(true);
        WorkflowDto.Response r = workflow.getByOrder(o.getId());
        assertThat(r.getCurrentStage()).isEqualTo(SHOOT_COMPLETED);
        assertThat(r.getNotes()).isEmpty();
        assertThat(r.getWarnings()).isEmpty();
    }

    @Test
    void missingPhotographerWarningClearsOnceSomeoneIsAssigned() {
        Order o = booking("1000", "1000");
        assertThat(workflow.getByOrder(o.getId()).getWarnings()).containsExactly("No photographer assigned");
        WorkflowDto.PlanRequest plan = new WorkflowDto.PlanRequest();
        plan.setOwnerId(photographer.getId());
        assertThat(workflow.updatePlan(o.getId(), plan).getWarnings()).isEmpty();
    }

    // ── Fixtures ──

    private void actAsOwner() {
        actAs(owner);
        when(tenant.isStudioAdmin()).thenReturn(true);
        when(tenant.canManageWork()).thenReturn(true);
        when(tenant.canSeeFinance()).thenReturn(true);
    }

    private void actAs(User u) {
        when(tenant.isStudioAdmin()).thenReturn(false);
        when(tenant.canManageWork()).thenReturn(false);
        when(tenant.canSeeFinance()).thenReturn(false);
        when(tenant.currentUser()).thenReturn(u);
        when(tenant.currentUsername()).thenReturn(u.getUsername());
        when(tenant.studioId()).thenReturn(studio.getId());
        when(tenant.resolveStudio(any())).thenReturn(studio.getId());
    }

    private User user(String name, Role.RoleName roleName, Studio s) {
        Role role = em.getEntityManager().createQuery("SELECT r FROM Role r WHERE r.name = :n", Role.class)
            .setParameter("n", roleName).getResultStream().findFirst()
            .orElseGet(() -> em.persist(Role.builder().name(roleName).build()));
        return em.persist(User.builder().username(name).fullName(name).email(name + "@example.com").password("x")
            .studio(s).roles(Set.of(role)).build());
    }

    private int orderSeq;

    private Order order(OrderStatus status, String total) {
        return Order.builder().studio(studio).client(client).orderNumber("T-" + ++orderSeq)
            .eventType(Order.EventType.WEDDING).eventDate(LocalDate.now())
            .totalAmount(total == null ? null : new BigDecimal(total)).status(status).build();
    }

    private Order booking(String total, String paid) {
        Order o = em.persist(order(OrderStatus.CONFIRMED, total));
        em.persist(WorkflowStatus.builder().order(o).currentStage(BOOKING_CONFIRMED).build());
        if (!"0".equals(paid)) pay(o, paid, Payment.PaymentStatus.PAID);
        em.flush();
        return o;
    }

    private void pay(Order o, String amount, Payment.PaymentStatus status) {
        em.persistAndFlush(Payment.builder().order(o).amount(new BigDecimal(amount)).paymentDate(LocalDate.now()).status(status).build());
    }

    private WorkflowStatus ws(Order o) {
        return workflows.findByOrderId(o.getId()).orElseThrow();
    }

    /** Puts a booking at a stage directly, without the checks. */
    private Order at(Order o, WorkflowStage stage) {
        WorkflowStatus w = ws(o);
        w.setCurrentStage(stage);
        w.setReachedAt(stage, LocalDateTime.now());
        if (stage.getStep() >= PHOTOS_COPIED.getStep()) w.setBackupConfirmedAt(LocalDateTime.now());
        o.setStatus(WorkflowRules.statusFor(stage));
        em.flush();
        return o;
    }

    private WorkflowDto.UpdateStageRequest move(WorkflowStage stage) {
        WorkflowDto.UpdateStageRequest r = new WorkflowDto.UpdateStageRequest();
        r.setStage(stage);
        return r;
    }

    private WorkflowDto.Response advance(Order o, WorkflowStage stage) {
        WorkflowDto.UpdateStageRequest r = move(stage);
        r.setBackupConfirmed(true);
        return workflow.advanceStage(o.getId(), r);
    }
}
