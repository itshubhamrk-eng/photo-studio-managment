package com.studio.photomgmt.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "subscription_plans", indexes = {
    @Index(name = "idx_sub_plans_active", columnList = "active_status"),
    @Index(name = "idx_sub_plans_key",    columnList = "plan_key")
})
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class SubscriptionPlanEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long planId;

    @Column(nullable = false, length = 100)
    private String planName;

    /** Unique code used by application logic (FREE_TRIAL, BASIC, PROFESSIONAL, ENTERPRISE). */
    @Column(nullable = false, unique = true, length = 50)
    private String planKey;

    @Column(nullable = false, precision = 10, scale = 2)
    @Builder.Default
    private BigDecimal price = BigDecimal.ZERO;

    /** Number of days the plan is valid. Null means ongoing (monthly billing). */
    @Column
    private Integer durationDays;

    /** Max employees allowed. Null means unlimited. */
    @Column
    private Integer maxEmployees;

    /** Max orders allowed per month. Null means unlimited. */
    @Column
    private Integer maxOrders;

    /** Max storage in GB. Null means unlimited. */
    @Column
    private Integer maxStorageGb;

    @Column(nullable = false)
    @Builder.Default
    private boolean activeStatus = true;

    /** True for the initial free trial plan. */
    @Column(nullable = false)
    @Builder.Default
    private boolean trial = false;

    /** Show "Most Popular" badge on pricing page. */
    @Column(nullable = false)
    @Builder.Default
    private boolean highlight = false;

    /** Newline-delimited feature list stored as text. */
    @Column(columnDefinition = "TEXT")
    private String featuresText;

    /** Display sort order on pricing page. */
    @Column(nullable = false)
    @Builder.Default
    private Integer sortOrder = 0;

    @CreationTimestamp
    @Column(updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    private LocalDateTime updatedAt;
}
