package com.studio.photomgmt.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "lead_follow_ups", indexes = {
    @Index(name = "idx_follow_up_lead_id", columnList = "lead_id")
})
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class LeadFollowUp {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "lead_id", nullable = false)
    private Lead lead;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String notes;

    @Enumerated(EnumType.STRING)
    private Lead.LeadStatus statusAfter;

    private LocalDate nextFollowUpDate;

    @Column(length = 100)
    private String createdByName;

    @CreationTimestamp
    @Column(updatable = false)
    private LocalDateTime createdAt;
}
