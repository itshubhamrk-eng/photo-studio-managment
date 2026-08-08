package com.studio.photomgmt.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "impersonation_audit_logs", indexes = {
    @Index(name = "idx_imp_admin",  columnList = "system_admin_id"),
    @Index(name = "idx_imp_studio", columnList = "studio_id"),
    @Index(name = "idx_imp_time",   columnList = "login_time")
})
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class ImpersonationAuditLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "system_admin_id", nullable = false)
    private Long systemAdminId;

    @Column(name = "system_admin_username", nullable = false, length = 50)
    private String systemAdminUsername;

    @Column(name = "studio_id", nullable = false)
    private Long studioId;

    @Column(name = "studio_name", nullable = false, length = 150)
    private String studioName;

    @Column(name = "admin_user_id", nullable = false)
    private Long adminUserId;

    @Column(name = "admin_username", nullable = false, length = 50)
    private String adminUsername;

    @Column(name = "ip_address", length = 45)
    private String ipAddress;

    @Column(name = "login_time", nullable = false)
    private LocalDateTime loginTime;

    @Column(name = "logout_time")
    private LocalDateTime logoutTime;
}
