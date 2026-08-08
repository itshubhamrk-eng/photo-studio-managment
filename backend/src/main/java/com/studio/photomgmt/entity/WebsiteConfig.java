package com.studio.photomgmt.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(name = "website_configs", indexes = {
    @Index(name = "idx_website_studio_id", columnList = "studio_id"),
    @Index(name = "idx_website_slug",      columnList = "slug")
})
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class WebsiteConfig {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "studio_id", nullable = false, unique = true)
    private Studio studio;

    /** URL-friendly identifier, e.g. "pk-clicks-photography" */
    @Column(nullable = false, unique = true, length = 100)
    private String slug;

    @Column(length = 200)
    private String tagline;

    @Column(columnDefinition = "TEXT")
    private String aboutText;

    @Column(length = 500)
    private String heroImagePath;

    @Column(length = 200)
    private String city;

    @Column(length = 100)
    private String whatsappNumber;

    @Column(length = 200)
    private String instagramUrl;

    @Column(length = 200)
    private String facebookUrl;

    @Column(length = 200)
    private String youtubeUrl;

    @Column(columnDefinition = "TEXT")
    private String servicesText;

    @Builder.Default
    private boolean published = false;

    @CreationTimestamp
    @Column(updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    private LocalDateTime updatedAt;
}
