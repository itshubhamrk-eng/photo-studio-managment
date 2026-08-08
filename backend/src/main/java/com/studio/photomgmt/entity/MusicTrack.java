package com.studio.photomgmt.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(name = "music_tracks", indexes = {
    @Index(name = "idx_music_tracks_studio", columnList = "studio_id")
})
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class MusicTrack {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Tenant FK — tracks belong to a single studio, reusable across all its orders */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "studio_id", nullable = false)
    private Studio studio;

    @Column(nullable = false, length = 150)
    private String trackName;

    @Column(nullable = false, length = 500)
    private String filePath;

    private Double durationSeconds;

    @Column(nullable = false)
    @Builder.Default
    private Boolean active = true;

    @Column(nullable = false)
    @Builder.Default
    private Integer sortOrder = 0;

    @CreationTimestamp
    @Column(updatable = false)
    private LocalDateTime createdAt;

    @Column(length = 50)
    private String createdBy;
}
