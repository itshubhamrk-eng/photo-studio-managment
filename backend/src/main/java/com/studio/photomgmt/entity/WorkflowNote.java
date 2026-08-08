package com.studio.photomgmt.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(name = "workflow_notes")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class WorkflowNote {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "workflow_status_id", nullable = false)
    private WorkflowStatus workflowStatus;

    @Enumerated(EnumType.STRING)
    private WorkflowStatus.WorkflowStage stage;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String note;

    @Column(length = 50)
    private String createdBy;

    @CreationTimestamp
    @Column(updatable = false)
    private LocalDateTime createdAt;
}
