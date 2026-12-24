package com.studio.photomgmt.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Entity
@Table(name = "workflow_statuses")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class WorkflowStatus {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "order_id", nullable = false, unique = true)
    private Order order;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private WorkflowStage currentStage = WorkflowStage.BOOKING_CONFIRMED;

    private LocalDateTime shootCompletedAt;
    private LocalDateTime photosCopiedAt;
    private LocalDateTime uploadedForSelectionAt;
    private LocalDateTime clientSelectedAt;
    private LocalDateTime sentForEditingAt;
    private LocalDateTime editingCompletedAt;
    private LocalDateTime albumDesigningAt;
    private LocalDateTime printingAt;
    private LocalDateTime deliveredAt;

    @Column(columnDefinition = "TEXT")
    private String shootNotes;

    @Column(columnDefinition = "TEXT")
    private String editingNotes;

    @Column(columnDefinition = "TEXT")
    private String albumNotes;

    @Column(columnDefinition = "TEXT")
    private String deliveryNotes;

    @ManyToOne
    @JoinColumn(name = "assigned_editor_id")
    private User assignedEditor;

    /** Who does the next task. Null = the default owner for the stage. Cleared on every stage change. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "stage_owner_id")
    private User stageOwner;

    /** When the next task is due. Null = the default for the stage. Cleared on every stage change. */
    private LocalDate stageDueDate;

    /** False when the package has no album, so designing and printing are skipped. Null = true. */
    private Boolean albumIncluded;

    /** When someone confirmed that two copies of the photos exist. */
    private LocalDateTime backupConfirmedAt;

    @Column(length = 50)
    private String backupConfirmedBy;

    @OneToMany(mappedBy = "workflowStatus", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<WorkflowNote> notes;

    @CreationTimestamp
    @Column(updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    private LocalDateTime updatedAt;

    public boolean hasAlbum() {
        return !Boolean.FALSE.equals(albumIncluded);
    }

    /** When the given stage was reached; null if unknown or skipped. */
    public LocalDateTime reachedAt(WorkflowStage stage) {
        return switch (stage) {
            case BOOKING_CONFIRMED      -> createdAt;
            case SHOOT_COMPLETED        -> shootCompletedAt;
            case PHOTOS_COPIED          -> photosCopiedAt;
            case UPLOADED_FOR_SELECTION -> uploadedForSelectionAt;
            case CLIENT_SELECTED_PHOTOS -> clientSelectedAt;
            case SENT_FOR_EDITING       -> sentForEditingAt;
            case EDITING_COMPLETED      -> editingCompletedAt;
            case ALBUM_DESIGNING        -> albumDesigningAt;
            case PRINTING               -> printingAt;
            case DELIVERED              -> deliveredAt;
        };
    }

    public void setReachedAt(WorkflowStage stage, LocalDateTime at) {
        switch (stage) {
            case BOOKING_CONFIRMED      -> { }
            case SHOOT_COMPLETED        -> shootCompletedAt = at;
            case PHOTOS_COPIED          -> photosCopiedAt = at;
            case UPLOADED_FOR_SELECTION -> uploadedForSelectionAt = at;
            case CLIENT_SELECTED_PHOTOS -> clientSelectedAt = at;
            case SENT_FOR_EDITING       -> sentForEditingAt = at;
            case EDITING_COMPLETED      -> editingCompletedAt = at;
            case ALBUM_DESIGNING        -> albumDesigningAt = at;
            case PRINTING               -> printingAt = at;
            case DELIVERED              -> deliveredAt = at;
        }
    }

    public enum WorkflowStage {
        BOOKING_CONFIRMED(1, "Booking Confirmed"),
        SHOOT_COMPLETED(2, "Shoot Completed"),
        PHOTOS_COPIED(3, "Photos Copied"),
        UPLOADED_FOR_SELECTION(4, "Uploaded for Selection"),
        CLIENT_SELECTED_PHOTOS(5, "Client Selected Photos"),
        SENT_FOR_EDITING(6, "Sent for Editing"),
        EDITING_COMPLETED(7, "Editing Completed"),
        ALBUM_DESIGNING(8, "Album Designing"),
        PRINTING(9, "Printing"),
        DELIVERED(10, "Delivered");

        private final int step;
        private final String label;

        WorkflowStage(int step, String label) {
            this.step = step;
            this.label = label;
        }

        public int getStep() { return step; }
        public String getLabel() { return label; }
    }
}
