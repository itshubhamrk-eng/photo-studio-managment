package com.studio.photomgmt.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "albums")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Album {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "order_id", nullable = false, unique = true)
    private Order order;

    @Column(length = 50)
    private String albumSize;

    private Integer totalSheets;

    private Integer totalPhotos;

    @Column(precision = 10, scale = 2)
    private BigDecimal printingCost;

    @Column(length = 100)
    private String vendorName;

    @Column(length = 100)
    private String vendorContact;

    @Enumerated(EnumType.STRING)
    @Builder.Default
    private AlbumStatus status = AlbumStatus.PENDING;

    private LocalDate sentForPrintingDate;

    private LocalDate expectedDeliveryDate;

    private LocalDate actualDeliveryDate;

    @Column(length = 255)
    private String trackingNumber;

    @Column(columnDefinition = "TEXT")
    private String notes;

    @Column(length = 50)
    private String albumType;

    @CreationTimestamp
    @Column(updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    private LocalDateTime updatedAt;

    @Column(length = 50)
    private String createdBy;

    public enum AlbumStatus {
        PENDING, DESIGNING, SENT_FOR_PRINTING, PRINTING, READY, DELIVERED
    }
}
