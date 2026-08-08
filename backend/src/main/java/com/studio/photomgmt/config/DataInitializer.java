package com.studio.photomgmt.config;

import com.studio.photomgmt.entity.*;
import com.studio.photomgmt.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * Seeds essential startup data (roles, default users, demo studio, free-trial subscription)
 * on every boot if they are absent. Safe to run multiple times — checks existence before inserting.
 * Uses ApplicationRunner so it runs after all @PostConstruct methods (including SubscriptionPlanService),
 * guaranteeing that subscription plans exist before we assign a FREE_TRIAL.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class DataInitializer implements ApplicationRunner {

    private final RoleRepository              roleRepository;
    private final UserRepository              userRepository;
    private final StudioRepository            studioRepository;
    private final StudioSubscriptionRepository subscriptionRepository;
    private final SubscriptionPlanRepository  planRepository;
    private final PasswordEncoder             passwordEncoder;

    @Override
    public void run(ApplicationArguments args) {
        seedRoles();
        seedSystemAdmin();
        seedStudioAdmin();
    }

    // ─── Roles ────────────────────────────────────────────────────────────────

    private void seedRoles() {
        int created = 0;
        for (Role.RoleName roleName : Role.RoleName.values()) {
            if (roleRepository.findByName(roleName).isEmpty()) {
                roleRepository.save(Role.builder().name(roleName).build());
                created++;
            }
        }
        if (created > 0) log.info("DataInitializer: seeded {} role(s)", created);
    }

    // ─── System Admin ─────────────────────────────────────────────────────────

    private void seedSystemAdmin() {
        if (userRepository.existsByUsername("sysadmin")) return;

        Role role = roleRepository.findByName(Role.RoleName.ROLE_SYSTEM_ADMIN).orElseThrow();
        userRepository.save(User.builder()
            .username("sysadmin")
            .email("sysadmin@photostudio.app")
            .password(passwordEncoder.encode("sysadmin@123"))
            .fullName("System Administrator")
            .enabled(true)
            .roles(new HashSet<>(Set.of(role)))
            .build());
        log.info("DataInitializer: seeded  sysadmin / sysadmin@123  [SYSTEM_ADMIN]");
    }

    // ─── Studio Admin ─────────────────────────────────────────────────────────

    private void seedStudioAdmin() {
        User admin = userRepository.findByUsername("admin").orElse(null);

        // admin exists and already has a studio — nothing to do
        if (admin != null && admin.getStudio() != null) return;

        Studio studio = getOrCreateDemoStudio();

        if (admin == null) {
            Role role = roleRepository.findByName(Role.RoleName.ROLE_STUDIO_ADMIN).orElseThrow();
            userRepository.save(User.builder()
                .username("admin")
                .email("admin@demo.photostudio.app")
                .password(passwordEncoder.encode("admin@123"))
                .fullName("Studio Admin")
                .studio(studio)
                .isStudioAdmin(true)
                .enabled(true)
                .roles(new HashSet<>(Set.of(role)))
                .build());
            log.info("DataInitializer: seeded  admin / admin@123  [STUDIO_ADMIN]");
        } else {
            // admin was seeded by seed.sql (Docker) but has no studio_id — link it now
            admin.setStudio(studio);
            userRepository.save(admin);
            log.info("DataInitializer: linked existing admin user to demo studio");
        }
    }

    // ─── Demo Studio + FREE_TRIAL subscription ────────────────────────────────

    private Studio getOrCreateDemoStudio() {
        List<Studio> existing = studioRepository.findAll();
        if (!existing.isEmpty()) return existing.get(0);

        Studio studio = studioRepository.save(Studio.builder()
            .studioName("Demo Photography Studio")
            .ownerName("Studio Admin")
            .email("demo@photostudio.app")
            .mobile("9876543210")
            .city("Mumbai")
            .state("Maharashtra")
            .storageLimitGb(50)
            .build());
        log.info("DataInitializer: created demo studio '{}'", studio.getStudioName());

        assignFreeTrial(studio);
        return studio;
    }

    private void assignFreeTrial(Studio studio) {
        planRepository.findAll().stream()
            .filter(p -> "FREE_TRIAL".equals(p.getPlanKey()))
            .findFirst()
            .ifPresentOrElse(
                plan -> {
                    int days = plan.getDurationDays() != null ? plan.getDurationDays() : 30;
                    subscriptionRepository.save(StudioSubscription.builder()
                        .studio(studio)
                        .plan(plan)
                        .startDate(LocalDate.now())
                        .endDate(LocalDate.now().plusDays(days))
                        .status(StudioSubscription.SubscriptionStatus.TRIAL)
                        .paymentStatus(StudioSubscription.PaymentStatus.PAID)
                        .amount(BigDecimal.ZERO)
                        .build());
                    log.info("DataInitializer: assigned FREE_TRIAL ({} days) to demo studio", days);
                },
                () -> log.warn("DataInitializer: FREE_TRIAL plan not found — studio has no subscription")
            );
    }
}
