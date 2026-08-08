package com.studio.photomgmt.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "asset_assignments", indexes = {
    @Index(name = "idx_assgn_asset",    columnList = "asset_id"),
    @Index(name = "idx_assgn_employee", columnList = "employee_id"),
    @Index(name = "idx_assgn_studio",   columnList = "studio_id"),
    @Index(name = "idx_assgn_status",   columnList = "assignment_status")
})
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class AssetAssignment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "studio_id", nullable = false)
    private Studio studio;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "asset_id", nullable = false)
    private Asset asset;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "employee_id", nullable = false)
    private Employee employee;

    @Column(nullable = false)
    private LocalDate assignedDate;

    private LocalDate expectedReturnDate;

    private LocalDate actualReturnDate;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private AssignmentStatus assignmentStatus = AssignmentStatus.ACTIVE;

    @Column(columnDefinition = "TEXT")
    private String assignmentRemarks;

    @Column(columnDefinition = "TEXT")
    private String returnRemarks;

    @Enumerated(EnumType.STRING)
    private Asset.AssetCondition conditionOnReturn;

    @Column(length = 50)
    private String assignedBy;

    @CreationTimestamp
    @Column(updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    private LocalDateTime updatedAt;

    public enum AssignmentStatus {
        ACTIVE, RETURNED, OVERDUE
    }
}
