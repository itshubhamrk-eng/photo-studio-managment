package com.studio.photomgmt.service;

import com.studio.photomgmt.dto.SubscriptionDto;
import com.studio.photomgmt.entity.SubscriptionPlanEntity;
import com.studio.photomgmt.exception.BusinessException;
import com.studio.photomgmt.exception.DuplicateResourceException;
import com.studio.photomgmt.exception.ResourceNotFoundException;
import com.studio.photomgmt.repository.SubscriptionPlanRepository;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Arrays;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class SubscriptionPlanService {

    private final SubscriptionPlanRepository planRepo;

    /** Seed default plans on first startup if none exist. */
    @PostConstruct
    public void initDefaultPlans() {
        if (planRepo.count() > 0) return;

        List<SubscriptionPlanEntity> defaults = Arrays.asList(
            SubscriptionPlanEntity.builder()
                .planName("Free Trial").planKey("FREE_TRIAL").price(BigDecimal.ZERO)
                .durationDays(15).maxEmployees(2).maxOrders(10).maxStorageGb(5)
                .trial(true).activeStatus(true).sortOrder(0)
                .featuresText("Basic photo management\nUp to 2 employees\n5 GB storage\nEmail support")
                .build(),
            SubscriptionPlanEntity.builder()
                .planName("Basic").planKey("BASIC").price(new BigDecimal("999"))
                .durationDays(30).maxEmployees(5).maxOrders(100).maxStorageGb(50)
                .activeStatus(true).sortOrder(1)
                .featuresText("All Trial features\nUp to 5 employees\n50 GB storage\nPriority support\nInvoicing & billing")
                .build(),
            SubscriptionPlanEntity.builder()
                .planName("Professional").planKey("PROFESSIONAL").price(new BigDecimal("2499"))
                .durationDays(30).maxEmployees(15).maxOrders(500).maxStorageGb(200)
                .activeStatus(true).highlight(true).sortOrder(2)
                .featuresText("All Basic features\nUp to 15 employees\n200 GB storage\nCustom branding\nClient portal\nAnalytics dashboard")
                .build(),
            SubscriptionPlanEntity.builder()
                .planName("Enterprise").planKey("ENTERPRISE").price(new BigDecimal("4999"))
                .durationDays(30).maxEmployees(null).maxOrders(null).maxStorageGb(null)
                .activeStatus(true).sortOrder(3)
                .featuresText("All Professional features\nUnlimited employees\nUnlimited orders\nUnlimited storage\nDedicated support\nWhite labeling\nAPI access")
                .build()
        );
        planRepo.saveAll(defaults);
        log.info("Seeded {} default subscription plans", defaults.size());
    }

    @Transactional(readOnly = true)
    public List<SubscriptionDto.PlanResponse> getAllPlans() {
        return planRepo.findAll().stream().map(this::toResponse).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<SubscriptionDto.PlanResponse> getActivePlans() {
        return planRepo.findByActiveStatusTrueOrderBySortOrderAsc()
            .stream().map(this::toResponse).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public SubscriptionDto.PlanResponse getPlanById(Long planId) {
        return toResponse(findPlanById(planId));
    }

    public SubscriptionDto.PlanResponse createPlan(SubscriptionDto.PlanRequest req) {
        if (planRepo.existsByPlanKey(req.getPlanKey())) {
            throw new DuplicateResourceException("Plan key already exists: " + req.getPlanKey());
        }
        SubscriptionPlanEntity entity = SubscriptionPlanEntity.builder()
            .planName(req.getPlanName())
            .planKey(req.getPlanKey().toUpperCase().replace(' ', '_'))
            .price(req.getPrice())
            .durationDays(req.getDurationDays())
            .maxEmployees(req.getMaxEmployees())
            .maxOrders(req.getMaxOrders())
            .maxStorageGb(req.getMaxStorageGb())
            .trial(req.isTrial())
            .highlight(req.isHighlight())
            .activeStatus(req.isActiveStatus())
            .featuresText(req.getFeaturesText())
            .sortOrder(req.getSortOrder() != null ? req.getSortOrder() : 0)
            .build();
        return toResponse(planRepo.save(entity));
    }

    public SubscriptionDto.PlanResponse updatePlan(Long planId, SubscriptionDto.PlanRequest req) {
        SubscriptionPlanEntity entity = findPlanById(planId);
        entity.setPlanName(req.getPlanName());
        entity.setPrice(req.getPrice());
        entity.setDurationDays(req.getDurationDays());
        entity.setMaxEmployees(req.getMaxEmployees());
        entity.setMaxOrders(req.getMaxOrders());
        entity.setMaxStorageGb(req.getMaxStorageGb());
        entity.setTrial(req.isTrial());
        entity.setHighlight(req.isHighlight());
        entity.setActiveStatus(req.isActiveStatus());
        entity.setFeaturesText(req.getFeaturesText());
        if (req.getSortOrder() != null) entity.setSortOrder(req.getSortOrder());
        return toResponse(planRepo.save(entity));
    }

    public void deletePlan(Long planId) {
        if (!planRepo.existsById(planId)) {
            throw new ResourceNotFoundException("Plan not found: " + planId);
        }
        planRepo.deleteById(planId);
    }

    // - Internal -

    SubscriptionPlanEntity findPlanById(Long planId) {
        return planRepo.findById(planId)
            .orElseThrow(() -> new ResourceNotFoundException("Subscription plan not found: " + planId));
    }

    public SubscriptionDto.PlanResponse toResponse(SubscriptionPlanEntity e) {
        SubscriptionDto.PlanResponse r = new SubscriptionDto.PlanResponse();
        r.setPlanId(e.getPlanId());
        r.setPlanName(e.getPlanName());
        r.setPlanKey(e.getPlanKey());
        r.setPrice(e.getPrice());
        r.setDurationDays(e.getDurationDays());
        r.setMaxEmployees(e.getMaxEmployees());
        r.setMaxOrders(e.getMaxOrders());
        r.setMaxStorageGb(e.getMaxStorageGb());
        r.setActiveStatus(e.isActiveStatus());
        r.setTrial(e.isTrial());
        r.setHighlight(e.isHighlight());
        r.setSortOrder(e.getSortOrder());
        r.setCreatedAt(e.getCreatedAt());
        if (e.getFeaturesText() != null) {
            r.setFeatures(Arrays.stream(e.getFeaturesText().split("\n"))
                .map(String::trim).filter(s -> !s.isEmpty()).collect(Collectors.toList()));
        }
        return r;
    }
}
