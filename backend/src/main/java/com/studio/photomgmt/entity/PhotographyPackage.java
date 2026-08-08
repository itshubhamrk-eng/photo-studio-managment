package com.studio.photomgmt.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "photography_packages", indexes = {
    @Index(name = "idx_packages_studio", columnList = "studio_id"),
    @Index(name = "idx_packages_event_type", columnList = "event_type")
})
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class PhotographyPackage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Tenant FK — packages belong to a single studio */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "studio_id", nullable = false)
    private Studio studio;

    @Column(nullable = false, length = 100)
    private String name;

    /** Null means the package applies to any event type */
    @Enumerated(EnumType.STRING)
    @Column(name = "event_type")
    private Order.EventType eventType;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(columnDefinition = "TEXT")
    private String deliverables;

    @Column(length = 100)
    private String durationLabel;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal price;

    @Column(precision = 12, scale = 2)
    private BigDecimal advanceAmount;

    @Column(nullable = false)
    @Builder.Default
    private Boolean active = true;

    @Column(nullable = false)
    @Builder.Default
    private Integer sortOrder = 0;

    @CreationTimestamp
    @Column(updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    private LocalDateTime updatedAt;

    @Column(length = 50)
    private String createdBy;
}
