package com.studio.photomgmt.service;

import com.studio.photomgmt.dto.ClientDto;
import com.studio.photomgmt.dto.LeadDto;
import com.studio.photomgmt.dto.OrderDto;
import com.studio.photomgmt.dto.PaymentDto;
import com.studio.photomgmt.entity.*;
import com.studio.photomgmt.exception.BusinessException;
import com.studio.photomgmt.exception.DuplicateResourceException;
import com.studio.photomgmt.exception.ResourceNotFoundException;
import com.studio.photomgmt.repository.*;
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

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@DataJpaTest(properties = "spring.jpa.properties.hibernate.dialect=org.hibernate.dialect.H2Dialect")
@Import({OrderService.class, OrderNumberGenerator.class, PaymentService.class, ClientService.class,
    LeadService.class, DashboardService.class, WorkflowService.class})
class BookingRulesTest {

    @Autowired OrderService orderService;
    @Autowired PaymentService paymentService;
    @Autowired ClientService clientService;
    @Autowired LeadService leadService;
    @Autowired DashboardService dashboardService;
    @Autowired StudioRepository studios;
    @Autowired ClientRepository clients;
    @Autowired OrderRepository orders;
    @Autowired PhotoRepository photos;
    @Autowired PaymentRepository payments;
    @Autowired TestEntityManager entities;
    @MockBean TenantContext tenant;

    Studio mine, other;
    Client client, otherClient;

    @BeforeEach
    void setUp() {
        mine = studio("mine");
        other = studio("other");
        client = client(mine, "9000000001");
        otherClient = client(other, "9000000002");
        when(tenant.resolveStudio(any())).thenReturn(mine.getId());
        when(tenant.studioId()).thenReturn(mine.getId());
        when(tenant.currentUsername()).thenReturn("tester");
        when(tenant.canSeeFinance()).thenReturn(true);
    }

    @Test
    void editingABookingKeepsPaymentsInTheBalance() {
        Long id = book(50000, 10000).getId();
        pay(id, 5000);

        assertThat(update(id, 50000, 10000).getPendingAmount()).isEqualByComparingTo("35000");
        assertThat(update(id, 60000, null).getPendingAmount()).isEqualByComparingTo("45000");
        assertThat(update(id, null, 12000).getPendingAmount()).isEqualByComparingTo("43000");
        assertThat(update(id, null, 0).getPendingAmount()).isEqualByComparingTo("55000");
        assertThat(payments.findByOrderId(id)).hasSize(1);
    }

    @Test
    void advanceCannotExceedTotal() {
        assertThatThrownBy(() -> book(100, 500)).isInstanceOf(BusinessException.class);
        Long id = book(1000, 500).getId();
        assertThatThrownBy(() -> update(id, 100, null)).isInstanceOf(BusinessException.class);
    }

    @Test
    void numberIsNotRepeatedAfterADelete() {
        Long first = book(100, 0).getId();
        String second = book(100, 0).getOrderNumber();
        entities.flush();
        entities.clear();
        orderService.delete(first);
        entities.flush();

        assertThat(book(100, 0).getOrderNumber()).isNotEqualTo(second);
    }

    @Test
    void listFiltersByClientAndSearch() {
        book(100, 0);
        Client second = client(mine, "9000000003");
        OrderDto.CreateRequest r = request(100, 0);
        r.setClientId(second.getId());
        orderService.create(r);

        assertThat(orderService.getAll(0, 20, null, null, null, null, second.getId(), null).getTotalElements()).isEqualTo(1);
        assertThat(orderService.getAll(0, 20, null, null, null, null, null, "9000000003").getTotalElements()).isEqualTo(1);
        assertThat(orderService.getAll(0, 20, null, null, null, null, null, " ").getTotalElements()).isEqualTo(2);
    }

    @Test
    void cannotBookAnotherStudiosClient() {
        OrderDto.CreateRequest r = request(100, 0);
        r.setClientId(otherClient.getId());
        assertThatThrownBy(() -> orderService.create(r)).isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void bookingWithPhotosAndClientWithBookingsAreNotDeleted() {
        Long id = book(100, 0).getId();
        photos.save(Photo.builder().order(orders.getReferenceById(id)).fileName("a.jpg").filePath("a.jpg")
            .photoType(Photo.PhotoType.PREVIEW).build());

        assertThatThrownBy(() -> orderService.delete(id)).isInstanceOf(BusinessException.class);
        assertThatThrownBy(() -> clientService.delete(client.getId())).isInstanceOf(BusinessException.class);
    }

    @Test
    void mobileIsUniquePerStudioOnly() {
        ClientDto.CreateRequest r = new ClientDto.CreateRequest();
        r.setName("Same person, other studio");
        r.setMobile(otherClient.getMobile());
        Long id = clientService.create(r).getId();

        ClientDto.UpdateRequest change = new ClientDto.UpdateRequest();
        change.setMobile(client.getMobile());
        assertThatThrownBy(() -> clientService.update(id, change)).isInstanceOf(DuplicateResourceException.class);
    }

    @Test
    void leadConvertsOnceAndUsesOwnStudiosClient() {
        LeadDto.CreateRequest r = new LeadDto.CreateRequest();
        r.setName("Lead");
        r.setMobile(otherClient.getMobile());
        Long id = leadService.create(r).getId();

        assertThat(leadService.convertToBooking(id).getClientId()).isNotEqualTo(otherClient.getId());
        assertThatThrownBy(() -> leadService.convertToBooking(id)).isInstanceOf(BusinessException.class);
    }

    @Test
    void dashboardCountsTodayAndHidesMoneyFromStaff() {
        OrderDto.CreateRequest r = request(100, 0);
        r.setEventDate(LocalDate.now());
        orderService.create(r);

        assertThat(dashboardService.getStats().getTodayShoots()).isEqualTo(1);
        assertThat(dashboardService.getStats().getPendingPayments()).isNotNull();
        when(tenant.canSeeFinance()).thenReturn(false);
        assertThat(dashboardService.getStats().getPendingPayments()).isNull();
    }

    private Studio studio(String key) {
        return studios.save(Studio.builder().studioName(key).ownerName("O").email(key + "@example.com").mobile("9000000000").build());
    }

    private Client client(Studio studio, String mobile) {
        return clients.save(Client.builder().studio(studio).name("Client").mobile(mobile).build());
    }

    private OrderDto.CreateRequest request(int total, int advance) {
        OrderDto.CreateRequest r = new OrderDto.CreateRequest();
        r.setClientId(client.getId());
        r.setEventType(Order.EventType.WEDDING);
        r.setEventDate(LocalDate.now().plusDays(3));
        r.setTotalAmount(BigDecimal.valueOf(total));
        r.setAdvanceAmount(BigDecimal.valueOf(advance));
        return r;
    }

    private OrderDto.Response book(int total, int advance) {
        return orderService.create(request(total, advance));
    }

    private OrderDto.Response update(Long id, Integer total, Integer advance) {
        OrderDto.UpdateRequest r = new OrderDto.UpdateRequest();
        if (total != null) r.setTotalAmount(BigDecimal.valueOf(total));
        if (advance != null) r.setAdvanceAmount(BigDecimal.valueOf(advance));
        return orderService.update(id, r);
    }

    private void pay(Long orderId, int amount) {
        PaymentDto.CreateRequest r = new PaymentDto.CreateRequest();
        r.setOrderId(orderId);
        r.setAmount(BigDecimal.valueOf(amount));
        r.setPaymentDate(LocalDate.now());
        paymentService.create(r);
    }
}
