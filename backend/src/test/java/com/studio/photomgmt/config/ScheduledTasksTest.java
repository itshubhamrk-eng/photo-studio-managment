package com.studio.photomgmt.config;

import com.studio.photomgmt.entity.*;
import com.studio.photomgmt.repository.*;
import com.studio.photomgmt.service.EmailService;
import com.studio.photomgmt.service.StudioSubscriptionService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.scheduling.support.CronExpression;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

/** No surrounding test transaction: the scheduler thread has none either. */
@DataJpaTest(properties = "spring.jpa.properties.hibernate.dialect=org.hibernate.dialect.H2Dialect")
@Import(ScheduledTasks.class)
@Transactional(propagation = Propagation.NOT_SUPPORTED)
class ScheduledTasksTest {

    @Autowired ScheduledTasks tasks;
    @Autowired StudioRepository studios;
    @Autowired ClientRepository clients;
    @Autowired OrderRepository orders;
    @Autowired PaymentRepository payments;
    @MockBean EmailService email;
    @MockBean StudioSubscriptionService subscriptions;

    Studio studio;
    Client client;

    @BeforeEach
    void setUp() {
        payments.deleteAll();
        orders.deleteAll();
        clients.deleteAll();
        studios.deleteAll();
        studio = studios.save(Studio.builder().studioName("S").ownerName("O").email("s@example.com").mobile("9000000000").build());
        client = clients.save(Client.builder().studio(studio).name("C").mobile("9000000001").email("c@example.com").build());
    }

    private Order order(String number, LocalDate date, Order.OrderStatus status) {
        return orders.save(Order.builder().studio(studio).client(client).orderNumber(number)
            .eventType(Order.EventType.WEDDING).eventDate(date).status(status).build());
    }

    @ParameterizedTest
    @CsvSource({"sendEventReminders,9", "sendPaymentReminders,10"})
    void remindersRunOnceADay(String method, int hour) throws Exception {
        CronExpression cron = CronExpression.parse(
            ScheduledTasks.class.getMethod(method).getAnnotation(Scheduled.class).cron());
        LocalDateTime first = cron.next(LocalDateTime.of(2026, 1, 1, 0, 0));
        assertThat(first).isEqualTo(LocalDateTime.of(2026, 1, 1, hour, 0));
        assertThat(cron.next(first)).isEqualTo(first.plusDays(1));
    }

    @Test
    void eventReminderSentForTomorrowButNotCancelled() {
        LocalDate tomorrow = LocalDate.now().plusDays(1);
        order("T-1", tomorrow, Order.OrderStatus.CONFIRMED);
        order("T-2", tomorrow, Order.OrderStatus.CANCELLED);
        order("T-3", tomorrow.plusDays(1), Order.OrderStatus.CONFIRMED);

        tasks.sendEventReminders();

        verify(email, times(1)).sendEventReminder("c@example.com", "C", "WEDDING", tomorrow.toString(), "To be confirmed");
        verifyNoMoreInteractions(email);
    }

    @Test
    void overduePaymentIsRemindedOnceAndStaysInOverdueList() {
        LocalDate today = LocalDate.now();
        Payment due = payments.save(Payment.builder().order(order("T-1", today, Order.OrderStatus.CONFIRMED))
            .amount(new BigDecimal("500")).dueDate(today.minusDays(1)).status(Payment.PaymentStatus.PENDING).build());

        tasks.sendPaymentReminders();
        tasks.sendPaymentReminders();

        verify(email, times(1)).sendPaymentReminder(eq("c@example.com"), eq("C"), eq("T-1"), anyString(), anyString());
        assertThat(payments.findById(due.getId()).orElseThrow().getStatus()).isEqualTo(Payment.PaymentStatus.OVERDUE);
        assertThat(payments.findOverduePayments(today)).hasSize(1);
        assertThat(payments.findOverdueByStudio(studio.getId(), today)).hasSize(1);
    }
}
