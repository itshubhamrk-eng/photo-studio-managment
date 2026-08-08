package com.studio.photomgmt.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(name = "studio_drive_connections", indexes = {
    @Index(name = "idx_drive_conn_studio_id", columnList = "studio_id")
})
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class StudioDriveConnection {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "studio_id", nullable = false, unique = true)
    private Studio studio;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private ConnectionStatus status = ConnectionStatus.CONNECTED;

    @Column(length = 255)
    private String connectedEmail;

    @Column(columnDefinition = "TEXT", nullable = false)
    private String encryptedRefreshToken;

    private LocalDateTime tokenExpiresAt;

    @Column(length = 100)
    private String driveRootFolderId;

    @Column(length = 100)
    private String connectedByUsername;

    private LocalDateTime connectedAt;

    @CreationTimestamp
    @Column(updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    private LocalDateTime updatedAt;

    public enum ConnectionStatus {
        CONNECTED, DISCONNECTED, ERROR
    }
}
