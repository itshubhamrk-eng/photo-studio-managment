package com.studio.photomgmt.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(name = "photos", indexes = {
    @Index(name = "idx_photos_order_id", columnList = "order_id"),
    @Index(name = "idx_photos_type", columnList = "photo_type"),
    @Index(name = "idx_photos_selected", columnList = "selected_by_client")
})
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Photo {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "order_id", nullable = false)
    private Order order;

    @Column(nullable = false, length = 255)
    private String fileName;

    @Column(nullable = false, length = 500)
    private String filePath;

    @Column(length = 500)
    private String previewPath;

    @Column(length = 500)
    private String watermarkedPath;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private PhotoType photoType;

    private Long fileSize;

    private Integer width;
    private Integer height;

    /** 64-bit average hash (aHash) used for near-duplicate / burst-shot detection. */
    private Long phash;

    /** Variance of Laplacian sharpness score; lower = blurrier. Null if not analyzable (e.g. undecodable RAW). */
    private Double sharpnessScore;

    @Builder.Default
    private boolean blurry = false;

    /** Shared id (= min photo id in the cluster) for photos detected as near-duplicates of each other. */
    private Long duplicateGroupId;

    /** True if AI review suggests removing this photo (blurry, or a lesser duplicate within its group). */
    @Builder.Default
    private boolean suggestedRemoval = false;

    @Builder.Default
    private boolean selectedByClient = false;

    @Builder.Default
    private boolean markedForAlbum = false;

    private Integer selectionOrder;

    @Column(columnDefinition = "TEXT")
    private String clientComment;

    /** Optional event-part grouping shown to the client as tabs (e.g. "Haldi", "Wedding"). */
    @Column(length = 100)
    private String folder;

    @Column(length = 50)
    private String uploadedBy;

    @CreationTimestamp
    @Column(updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    private LocalDateTime updatedAt;

    public enum PhotoType {
        RAW, PREVIEW, SELECTED, EDITED, ALBUM, THUMBNAIL
    }
}
