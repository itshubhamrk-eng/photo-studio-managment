package com.studio.photomgmt.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(name = "highlight_reels", indexes = {
    @Index(name = "idx_highlight_reels_order_id", columnList = "order_id"),
    @Index(name = "idx_highlight_reels_status", columnList = "status")
})
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class HighlightReel {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "order_id", nullable = false)
    private Order order;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private ReelStatus status = ReelStatus.QUEUED;

    @Column(nullable = false)
    private Integer targetDurationSeconds;

    /** Optional background track from the studio's reusable music library; null = keep original synced audio. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "music_track_id")
    private MusicTrack musicTrack;

    @Column(length = 500)
    private String outputFilePath;

    private Double actualDurationSeconds;

    @Column(columnDefinition = "TEXT")
    private String errorMessage;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "requested_by")
    private User requestedBy;

    @CreationTimestamp
    @Column(updatable = false)
    private LocalDateTime createdAt;

    private LocalDateTime completedAt;

    public enum ReelStatus {
        QUEUED, PROCESSING, COMPLETED, FAILED
    }
}
