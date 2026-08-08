package com.studio.photomgmt.config;

import com.studio.photomgmt.entity.Order;
import com.studio.photomgmt.entity.Payment;
import com.studio.photomgmt.repository.OrderRepository;
import com.studio.photomgmt.repository.PaymentRepository;
import com.studio.photomgmt.service.EmailService;
import com.studio.photomgmt.service.StudioSubscriptionService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.util.List;

@Component
@RequiredArgsConstructor
@Slf4j
public class ScheduledTasks {

    private final OrderRepository orderRepository;
    private final PaymentRepository paymentRepository;
    private final EmailService emailService;
    private final StudioSubscriptionService subscriptionService;

    @Scheduled(cron = "0 9 * * * *")
    public void sendEventReminders() {
        List<Order> tomorrow = orderRepository.findByEventDateBetween(
            LocalDate.now().plusDays(1), LocalDate.now().plusDays(1));

        for (Order order : tomorrow) {
            String email = order.getClient().getEmail();
            if (email != null) {
                emailService.sendEventReminder(
                    email,
                    order.getClient().getName(),
                    order.getEventType().name(),
                    order.getEventDate().toString(),
                    order.getLocation());
            }
        }
        log.info("Sent {} event reminders", tomorrow.size());
    }

    @Scheduled(cron = "0 10 * * * *")
    public void sendPaymentReminders() {
        List<Payment> overdue = paymentRepository.findOverduePayments(LocalDate.now());

        for (Payment payment : overdue) {
            String email = payment.getOrder().getClient().getEmail();
            if (email != null) {
                emailService.sendPaymentReminder(
                    email,
                    payment.getOrder().getClient().getName(),
                    payment.getOrder().getOrderNumber(),
                    payment.getAmount().toString(),
                    payment.getDueDate().toString());
                payment.setStatus(Payment.PaymentStatus.OVERDUE);
            }
        }
        log.info("Processed {} overdue payments", overdue.size());
    }

    /** Runs at 00:05 daily — marks subscriptions whose end date has passed as EXPIRED. */
    @Scheduled(cron = "0 5 0 * * *")
    public void expireOverdueSubscriptions() {
        subscriptionService.expireOverdueSubscriptions();
    }

    /** Runs at 08:00 daily — sends expiry warning emails (30/15/7/3/1 days before). */
    @Scheduled(cron = "0 0 8 * * *")
    public void notifyExpiringSubscriptions() {
        subscriptionService.notifyExpiringSubscriptions();
    }
}
