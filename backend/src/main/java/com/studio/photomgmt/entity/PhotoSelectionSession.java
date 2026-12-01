package com.studio.photomgmt.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

/**
 * Client photo-selection access for one order. The studio shares a link containing
 * {@link #accessKey} (unguessable) plus a 6-digit {@link #pin}; after the PIN is verified
 * the client gets a scoped "photo-selection" token and picks favourites from the order's
 * PREVIEW photos without having a user account.
 */
@Entity
@Table(name = "photo_selection_sessions", indexes = {
    @Index(name = "idx_photo_sel_access_key", columnList = "access_key", unique = true)
})
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class PhotoSelectionSession {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "order_id", nullable = false, unique = true)
    private Order order;

    /** Random URL-safe key embedded in the share link. */
    @Column(name = "access_key", nullable = false, unique = true, length = 64)
    private String accessKey;

    /** 6-digit code the client types. Stored readable so the studio can re-share it. */
    @Column(nullable = false, length = 6)
    private String pin;

    /** Max photos the client may select; null = unlimited. */
    private Integer maxSelection;

    /** Studio can switch access off without deleting the session. */
    @Builder.Default
    private boolean active = true;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private Status status = Status.OPEN;

    private LocalDateTime submittedAt;

    /** Bumped whenever the PIN is regenerated so previously issued client tokens stop working. */
    @Builder.Default
    private int tokenVersion = 1;

    /** Brute-force protection for PIN entry. */
    @Builder.Default
    private int failedAttempts = 0;

    private LocalDateTime lockedUntil;

    @Column(length = 50)
    private String createdBy;

    @CreationTimestamp
    @Column(updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    private LocalDateTime updatedAt;

    public enum Status {
        /** Client can still change the selection. */
        OPEN,
        /** Client pressed Submit; selection is locked until the studio unlocks it. */
        SUBMITTED
    }
}
