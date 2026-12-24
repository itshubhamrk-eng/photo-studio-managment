package com.studio.photomgmt.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
@Slf4j
public class EmailService {

    private final JavaMailSender mailSender;

    @Value("${spring.mail.username:noreply@studio.com}")
    private String fromEmail;

    @Value("${app.frontend-url}")
    private String frontendUrl;

    @Async
    public void sendPasswordResetEmail(String to, String name, String token) {
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(fromEmail);
            message.setTo(to);
            message.setSubject("Password Reset Request - Photography Studio");
            message.setText(String.format("""
                Dear %s,

                We received a request to reset your password.

                Open this link to choose a new password:
                %s

                This link expires in 1 hour.

                If you did not request this, please ignore this email.

                Regards,
                Photography Studio Team
                """, name, frontendUrl + "/auth/reset-password?token=" + token));
            mailSender.send(message);
        } catch (Exception e) {
            log.error("Failed to send password reset email to {}: {}", to, e.getMessage());
        }
    }

    @Async
    public void sendPaymentReminder(String to, String clientName, String orderNumber,
                                     String amount, String dueDate) {
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(fromEmail);
            message.setTo(to);
            message.setSubject("Payment Reminder - Order " + orderNumber);
            message.setText(String.format("""
                Dear %s,

                This is a reminder that a payment of ₹%s is due on %s for Order #%s.

                Please make the payment at your earliest convenience.

                Regards,
                Photography Studio Team
                """, clientName, amount, dueDate, orderNumber));
            mailSender.send(message);
        } catch (Exception e) {
            log.error("Failed to send payment reminder to {}: {}", to, e.getMessage());
        }
    }

    @Async
    public void sendStudioCreatedEmail(String to, String ownerName, String username,
                                        String password, String studioName) {
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(fromEmail);
            message.setTo(to);
            message.setSubject("Welcome to Studio Pro — Your Studio Account is Ready");
            message.setText(String.format("""
                Dear %s,

                Your studio "%s" has been successfully created on Studio Pro.

                Your login credentials:
                  Username : %s
                  Password : %s

                Please log in and change your password immediately.

                Portal URL: http://localhost:5200

                Regards,
                Studio Pro Platform Team
                """, ownerName, studioName, username, password));
            mailSender.send(message);
        } catch (Exception e) {
            log.error("Failed to send studio-created email to {}: {}", to, e.getMessage());
        }
    }

    @Async
    public void sendEmployeeWelcomeEmail(String to, String name, String username,
                                          String password, String studioName) {
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(fromEmail);
            message.setTo(to);
            message.setSubject("Welcome to " + studioName + " — Your Employee Account");
            message.setText(String.format("""
                Dear %s,

                You have been added as an employee of "%s" on Studio Pro.

                Your login credentials:
                  Username : %s
                  Password : %s

                Please log in and change your password.

                Regards,
                %s
                """, name, studioName, username, password, studioName));
            mailSender.send(message);
        } catch (Exception e) {
            log.error("Failed to send employee welcome email to {}: {}", to, e.getMessage());
        }
    }

    @Async
    public void sendSubscriptionExpiryWarning(String to, String ownerName,
                                               String planName, int daysRemaining, String expiryDate) {
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(fromEmail);
            message.setTo(to);
            message.setSubject("Subscription Expiring in " + daysRemaining + " Day(s) — Action Required");
            message.setText(String.format("""
                Dear %s,

                Your %s subscription will expire in %d day(s) on %s.

                To avoid interruption to your studio services, please renew your plan before expiry.

                Log in to your portal: http://localhost:5200/subscription

                If you have any questions, please contact our support team.

                Regards,
                Studio Pro Platform Team
                """, ownerName, planName, daysRemaining, expiryDate));
            mailSender.send(message);
        } catch (Exception e) {
            log.error("Failed to send subscription expiry warning to {}: {}", to, e.getMessage());
        }
    }

    @Async
    public void sendEventReminder(String to, String clientName, String eventType,
                                   String eventDate, String location) {
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(fromEmail);
            message.setTo(to);
            message.setSubject("Event Tomorrow - " + eventType);
            message.setText(String.format("""
                Dear %s,

                This is a reminder that your %s is scheduled for tomorrow, %s.

                Location: %s

                We look forward to capturing your special moments!

                Regards,
                Photography Studio Team
                """, clientName, eventType, eventDate, location));
            mailSender.send(message);
        } catch (Exception e) {
            log.error("Failed to send event reminder to {}: {}", to, e.getMessage());
        }
    }
}
