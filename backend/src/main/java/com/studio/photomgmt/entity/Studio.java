package com.studio.photomgmt.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Entity
@Table(name = "studios", indexes = {
    @Index(name = "idx_studios_status", columnList = "status"),
    @Index(name = "idx_studios_email",  columnList = "email")
})
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Studio {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 150)
    private String studioName;

    @Column(nullable = false, length = 100)
    private String ownerName;

    @Column(nullable = false, unique = true, length = 100)
    private String email;

    @Column(nullable = false, length = 20)
    private String mobile;

    @Column(length = 255)
    private String address;

    @Column(length = 100)
    private String city;

    @Column(length = 50)
    private String state;

    @Column(length = 500)
    private String logoPath;

    @Column(length = 15)
    private String gstNumber;

    @Column(length = 10)
    private String panNumber;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private StudioStatus status = StudioStatus.ACTIVE;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private SubscriptionPlan subscriptionPlan = SubscriptionPlan.PROFESSIONAL;

    @Column(nullable = false)
    @Builder.Default
    private Integer storageLimitGb = 50;

    @Column(nullable = false, precision = 10, scale = 2)
    @Builder.Default
    private BigDecimal storageUsedGb = BigDecimal.ZERO;

    @OneToMany(mappedBy = "studio", fetch = FetchType.LAZY)
    private List<User> users;

    @OneToMany(mappedBy = "studio", fetch = FetchType.LAZY)
    private List<Employee> employees;

    @CreationTimestamp
    @Column(updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    private LocalDateTime updatedAt;

    @Column(length = 50)
    private String createdBy;

    public enum StudioStatus {
        ACTIVE, SUSPENDED, INACTIVE
    }

    public enum SubscriptionPlan {
        FREE, BASIC, PROFESSIONAL, ENTERPRISE
    }
}
