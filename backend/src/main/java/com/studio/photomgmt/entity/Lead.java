package com.studio.photomgmt.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Entity
@Table(name = "leads", indexes = {
    @Index(name = "idx_leads_studio_id", columnList = "studio_id"),
    @Index(name = "idx_leads_status",    columnList = "status"),
    @Index(name = "idx_leads_mobile",    columnList = "mobile"),
    @Index(name = "idx_leads_source",    columnList = "source")
})
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Lead {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "studio_id", nullable = false)
    private Studio studio;

    @Column(nullable = false, length = 100)
    private String name;

    @Column(nullable = false, length = 20)
    private String mobile;

    @Column(length = 100)
    private String email;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private LeadSource source = LeadSource.WEBSITE;

    @Enumerated(EnumType.STRING)
    private EventType eventType;

    private LocalDate eventDate;

    @Column(length = 255)
    private String location;

    @Column(precision = 12, scale = 2)
    private BigDecimal budget;

    @Column(columnDefinition = "TEXT")
    private String message;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private LeadStatus status = LeadStatus.NEW;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "assigned_to_id")
    private User assignedTo;

    private LocalDateTime assignedAt;

    @Column(length = 100)
    private String assignedByName;

    @OneToMany(mappedBy = "lead", cascade = CascadeType.ALL, fetch = FetchType.LAZY, orphanRemoval = true)
    private List<LeadFollowUp> followUps;

    private Long convertedOrderId;
    private Long convertedClientId;
    private LocalDateTime convertedAt;

    @CreationTimestamp
    @Column(updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    private LocalDateTime updatedAt;

    // ── Enums ──────────────────────────────────────────────────────

    public enum LeadSource {
        WEBSITE, WHATSAPP, INSTAGRAM, FACEBOOK, GOOGLE_ADS, REFERRAL, WALK_IN, MANUAL
    }

    public enum LeadStatus {
        NEW, CONTACTED, FOLLOW_UP, QUOTATION_SENT, NEGOTIATION, CONFIRMED, CONVERTED, LOST
    }

    public enum EventType {
        WEDDING, ENGAGEMENT, PRE_WEDDING, BIRTHDAY, MATERNITY, CORPORATE, PORTRAIT, OTHER
    }
}
