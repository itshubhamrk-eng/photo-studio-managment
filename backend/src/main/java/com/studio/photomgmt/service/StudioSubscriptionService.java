package com.studio.photomgmt.service;

import com.studio.photomgmt.dto.SubscriptionDto;
import com.studio.photomgmt.entity.StudioSubscription;
import com.studio.photomgmt.entity.StudioSubscription.PaymentStatus;
import com.studio.photomgmt.entity.StudioSubscription.SubscriptionStatus;
import com.studio.photomgmt.entity.Studio;
import com.studio.photomgmt.entity.SubscriptionPlanEntity;
import com.studio.photomgmt.exception.BusinessException;
import com.studio.photomgmt.exception.ResourceNotFoundException;
import com.studio.photomgmt.repository.EmployeeRepository;
import com.studio.photomgmt.repository.OrderRepository;
import com.studio.photomgmt.repository.StudioRepository;
import com.studio.photomgmt.repository.StudioSubscriptionRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class StudioSubscriptionService {

    private final StudioSubscriptionRepository subscriptionRepo;
    private final StudioRepository studioRepo;
    private final SubscriptionPlanService planService;
    private final EmployeeRepository employeeRepo;
    private final OrderRepository orderRepo;
    private final EmailService emailService;

    // - Status resolution -

    @Transactional(readOnly = true)
    public SubscriptionDto.SubscriptionStatusInfo getStatusInfo(Long studioId) {
        Optional<StudioSubscription> opt = subscriptionRepo.findActiveByStudioId(studioId);
        SubscriptionDto.SubscriptionStatusInfo info = new SubscriptionDto.SubscriptionStatusInfo();

        if (opt.isEmpty()) {
            info.setStatus("NONE");
            info.setAccessBlocked(true);
            return info;
        }

        StudioSubscription sub = opt.get();
        long daysRemaining = ChronoUnit.DAYS.between(LocalDate.now(), sub.getEndDate());

        info.setStatus(sub.getStatus().name());
        info.setPlanName(sub.getPlan().getPlanName());
        info.setExpiryDate(sub.getEndDate());
        info.setDaysRemaining((int) Math.max(0, daysRemaining));

        switch (sub.getStatus()) {
            case TRIAL -> {
                info.setShowTrialBanner(true);
                info.setShowExpiryWarning(daysRemaining <= 7);
                info.setAccessBlocked(false);
            }
            case ACTIVE -> {
                info.setShowTrialBanner(false);
                info.setShowExpiryWarning(daysRemaining <= 7);
                info.setAccessBlocked(false);
            }
            case EXPIRED, CANCELLED -> {
                info.setAccessBlocked(true);
            }
            case SUSPENDED -> {
                info.setAccessBlocked(true);
            }
        }
        return info;
    }

    // - Usage tracking -

    @Transactional(readOnly = true)
    public SubscriptionDto.UsageInfo getUsage(Long studioId) {
        Optional<StudioSubscription> opt = subscriptionRepo.findActiveByStudioId(studioId);
        SubscriptionDto.UsageInfo usage = new SubscriptionDto.UsageInfo();

        if (opt.isEmpty()) {
            return usage;
        }

        SubscriptionPlanEntity plan = opt.get().getPlan();
        Studio studio = studioRepo.findById(studioId)
            .orElseThrow(() -> new ResourceNotFoundException("Studio not found: " + studioId));

        int empCount = (int) employeeRepo.countByStudioIdAndStatus(studioId, com.studio.photomgmt.entity.Employee.EmployeeStatus.ACTIVE);
        long orderCount = orderRepo.countByStudioId(studioId);

        usage.setEmployeeCount(empCount);
        usage.setMaxEmployees(plan.getMaxEmployees());
        usage.setOrderCount(orderCount);
        usage.setMaxOrders(plan.getMaxOrders());
        usage.setStorageUsedGb(studio.getStorageUsedGb());
        usage.setMaxStorageGb(plan.getMaxStorageGb());
        usage.setEmployeeLimitReached(plan.getMaxEmployees() != null && empCount >= plan.getMaxEmployees());
        usage.setOrderLimitReached(plan.getMaxOrders() != null && orderCount >= plan.getMaxOrders());
        usage.setStorageLimitReached(plan.getMaxStorageGb() != null
            && studio.getStorageUsedGb().compareTo(BigDecimal.valueOf(plan.getMaxStorageGb())) >= 0);

        return usage;
    }

    // - Limit enforcement (called by other services before create) -

    public void enforceEmployeeLimit(Long studioId) {
        Optional<StudioSubscription> opt = subscriptionRepo.findActiveByStudioId(studioId);
        if (opt.isEmpty()) throw new BusinessException("No active subscription. Please subscribe to add employees.");
        SubscriptionPlanEntity plan = opt.get().getPlan();
        if (plan.getMaxEmployees() == null) return;
        int count = (int) employeeRepo.countByStudioIdAndStatus(studioId, com.studio.photomgmt.entity.Employee.EmployeeStatus.ACTIVE);
        if (count >= plan.getMaxEmployees()) {
            throw new BusinessException("Employee limit reached (" + plan.getMaxEmployees()
                + "). Upgrade your plan to add more employees.");
        }
    }

    public void enforceOrderLimit(Long studioId) {
        Optional<StudioSubscription> opt = subscriptionRepo.findActiveByStudioId(studioId);
        if (opt.isEmpty()) throw new BusinessException("No active subscription. Please subscribe to create orders.");
        SubscriptionPlanEntity plan = opt.get().getPlan();
        if (plan.getMaxOrders() == null) return;
        long count = orderRepo.countByStudioId(studioId);
        if (count >= plan.getMaxOrders()) {
            throw new BusinessException("Order limit reached (" + plan.getMaxOrders()
                + "). Upgrade your plan to create more orders.");
        }
    }

    public void enforceStorageLimit(Long studioId, long fileSizeMb) {
        Optional<StudioSubscription> opt = subscriptionRepo.findActiveByStudioId(studioId);
        if (opt.isEmpty()) throw new BusinessException("No active subscription. Please subscribe to upload files.");
        SubscriptionPlanEntity plan = opt.get().getPlan();
        if (plan.getMaxStorageGb() == null) return;
        Studio studio = studioRepo.findById(studioId)
            .orElseThrow(() -> new ResourceNotFoundException("Studio not found"));
        BigDecimal usedAfter = studio.getStorageUsedGb()
            .add(BigDecimal.valueOf(fileSizeMb).divide(BigDecimal.valueOf(1024)));
        if (usedAfter.compareTo(BigDecimal.valueOf(plan.getMaxStorageGb())) > 0) {
            throw new BusinessException("Storage limit exceeded. Upgrade your plan to upload more files.");
        }
    }

    // - Self-service plan selection (Studio Admin) -

    public SubscriptionDto.SubscriptionResponse selfActivate(Long studioId,
                                                              SubscriptionDto.SelfActivateRequest req) {
        Studio studio = studioRepo.findById(studioId)
            .orElseThrow(() -> new ResourceNotFoundException("Studio not found: " + studioId));
        SubscriptionPlanEntity plan = planService.findPlanById(req.getPlanId());

        // Cancel any existing active/trial subscription
        subscriptionRepo.findActiveByStudioId(studioId).ifPresent(existing -> {
            existing.setStatus(SubscriptionStatus.CANCELLED);
            subscriptionRepo.save(existing);
        });

        LocalDate start = LocalDate.now();
        LocalDate end   = plan.getDurationDays() != null
            ? start.plusDays(plan.getDurationDays())
            : start.plusDays(30);

        StudioSubscription sub = StudioSubscription.builder()
            .studio(studio)
            .plan(plan)
            .startDate(start)
            .endDate(end)
            .status(plan.isTrial() ? SubscriptionStatus.TRIAL : SubscriptionStatus.ACTIVE)
            .paymentStatus(plan.getPrice().compareTo(BigDecimal.ZERO) == 0
                ? PaymentStatus.PAID : PaymentStatus.PENDING)
            .amount(plan.getPrice())
            .transactionReference(req.getTransactionReference())
            .build();

        StudioSubscription saved = subscriptionRepo.save(sub);
        log.info("Studio {} self-activated plan '{}'", studioId, plan.getPlanName());
        return toResponse(saved);
    }

    // - Billing history -

    @Transactional(readOnly = true)
    public List<SubscriptionDto.SubscriptionResponse> getBillingHistory(Long studioId) {
        return subscriptionRepo.findByStudio_IdOrderByCreatedAtDesc(studioId)
            .stream().map(this::toResponse).collect(Collectors.toList());
    }

    // - System Admin operations -

    public SubscriptionDto.SubscriptionResponse assignPlan(SubscriptionDto.AssignPlanRequest req) {
        Studio studio = studioRepo.findById(req.getStudioId())
            .orElseThrow(() -> new ResourceNotFoundException("Studio not found: " + req.getStudioId()));
        SubscriptionPlanEntity plan = planService.findPlanById(req.getPlanId());

        // Cancel any existing active subscription
        subscriptionRepo.findActiveByStudioId(req.getStudioId()).ifPresent(existing -> {
            existing.setStatus(SubscriptionStatus.CANCELLED);
            subscriptionRepo.save(existing);
        });

        StudioSubscription sub = StudioSubscription.builder()
            .studio(studio)
            .plan(plan)
            .startDate(req.getStartDate())
            .endDate(req.getEndDate())
            .status(plan.isTrial() ? SubscriptionStatus.TRIAL : SubscriptionStatus.ACTIVE)
            .paymentStatus(PaymentStatus.valueOf(req.getPaymentStatus().toUpperCase()))
            .amount(req.getAmount())
            .transactionReference(req.getTransactionReference())
            .adminNotes(req.getAdminNotes())
            .build();

        StudioSubscription saved = subscriptionRepo.save(sub);
        log.info("Assigned plan '{}' to studio {}", plan.getPlanName(), studio.getId());
        return toResponse(saved);
    }

    public SubscriptionDto.SubscriptionResponse extendSubscription(Long subscriptionId,
                                                                    SubscriptionDto.ExtendRequest req) {
        StudioSubscription sub = subscriptionRepo.findById(subscriptionId)
            .orElseThrow(() -> new ResourceNotFoundException("Subscription not found: " + subscriptionId));

        sub.setEndDate(sub.getEndDate().plusDays(req.getDays()));
        if (sub.getStatus() == SubscriptionStatus.EXPIRED) {
            sub.setStatus(SubscriptionStatus.ACTIVE);
        }
        if (req.getAdminNotes() != null) sub.setAdminNotes(req.getAdminNotes());

        log.info("Extended subscription {} by {} days", subscriptionId, req.getDays());
        return toResponse(subscriptionRepo.save(sub));
    }

    public SubscriptionDto.SubscriptionResponse suspendSubscription(Long subscriptionId, String reason) {
        StudioSubscription sub = subscriptionRepo.findById(subscriptionId)
            .orElseThrow(() -> new ResourceNotFoundException("Subscription not found: " + subscriptionId));
        sub.setStatus(SubscriptionStatus.SUSPENDED);
        if (reason != null) sub.setAdminNotes(reason);
        return toResponse(subscriptionRepo.save(sub));
    }

    public SubscriptionDto.SubscriptionResponse reactivateSubscription(Long subscriptionId) {
        StudioSubscription sub = subscriptionRepo.findById(subscriptionId)
            .orElseThrow(() -> new ResourceNotFoundException("Subscription not found: " + subscriptionId));
        sub.setStatus(SubscriptionStatus.ACTIVE);
        return toResponse(subscriptionRepo.save(sub));
    }

    // - System Admin dashboard stats -

    @Transactional(readOnly = true)
    public SubscriptionDto.AdminDashboardStats getAdminStats() {
        SubscriptionDto.AdminDashboardStats stats = new SubscriptionDto.AdminDashboardStats();
        stats.setActiveSubscriptions(subscriptionRepo.countByStatus(SubscriptionStatus.ACTIVE));
        stats.setTrialSubscriptions(subscriptionRepo.countByStatus(SubscriptionStatus.TRIAL));
        stats.setExpiredSubscriptions(subscriptionRepo.countByStatus(SubscriptionStatus.EXPIRED));
        stats.setSuspendedSubscriptions(subscriptionRepo.countByStatus(SubscriptionStatus.SUSPENDED));

        LocalDateTime now = LocalDateTime.now();
        BigDecimal revenue = subscriptionRepo.sumRevenueByYearMonth(now.getYear(), now.getMonthValue());
        stats.setMonthlyRevenue(revenue != null ? revenue : BigDecimal.ZERO);

        List<SubscriptionDto.SubscriptionResponse> expiring = subscriptionRepo
            .findExpiringSoon(LocalDate.now(), LocalDate.now().plusDays(30))
            .stream().map(this::toResponse).collect(Collectors.toList());
        stats.setExpiringSoon(expiring);
        return stats;
    }

    @Transactional(readOnly = true)
    public List<SubscriptionDto.SubscriptionResponse> getAllActiveSubscriptions() {
        return subscriptionRepo.findByStatusOrderByEndDateAsc(SubscriptionStatus.ACTIVE)
            .stream().map(this::toResponse).collect(Collectors.toList());
    }

    // - Scheduled expiry job (called from ScheduledTasks) -

    public void expireOverdueSubscriptions() {
        List<StudioSubscription> expired = subscriptionRepo.findExpired(LocalDate.now());
        for (StudioSubscription sub : expired) {
            sub.setStatus(SubscriptionStatus.EXPIRED);
            subscriptionRepo.save(sub);
            log.info("Expired subscription {} for studio {}", sub.getSubscriptionId(), sub.getStudio().getId());
        }
        log.info("Expired {} overdue subscriptions", expired.size());
    }

    public void notifyExpiringSubscriptions() {
        int[] daysBefore = {30, 15, 7, 3, 1};
        for (int days : daysBefore) {
            LocalDate target = LocalDate.now().plusDays(days);
            List<StudioSubscription> subs = subscriptionRepo.findExpiringSoon(target, target);
            for (StudioSubscription sub : subs) {
                String email = sub.getStudio().getEmail();
                if (email != null) {
                    emailService.sendSubscriptionExpiryWarning(
                        email,
                        sub.getStudio().getOwnerName(),
                        sub.getPlan().getPlanName(),
                        days,
                        sub.getEndDate().toString()
                    );
                }
            }
        }
    }

    // - Mapper -

    private SubscriptionDto.SubscriptionResponse toResponse(StudioSubscription sub) {
        SubscriptionDto.SubscriptionResponse r = new SubscriptionDto.SubscriptionResponse();
        r.setSubscriptionId(sub.getSubscriptionId());
        r.setStudioId(sub.getStudio().getId());
        r.setStudioName(sub.getStudio().getStudioName());
        r.setPlan(planService.toResponse(sub.getPlan()));
        r.setStartDate(sub.getStartDate());
        r.setEndDate(sub.getEndDate());
        r.setStatus(sub.getStatus().name());
        r.setPaymentStatus(sub.getPaymentStatus().name());
        r.setAmount(sub.getAmount());
        r.setTransactionReference(sub.getTransactionReference());
        r.setAdminNotes(sub.getAdminNotes());
        r.setCreatedAt(sub.getCreatedAt());
        long days = ChronoUnit.DAYS.between(LocalDate.now(), sub.getEndDate());
        r.setDaysRemaining((int) Math.max(0, days));
        return r;
    }
}
