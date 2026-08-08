package com.studio.photomgmt.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "roles")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Role {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, unique = true)
    private RoleName name;

    public enum RoleName {
        /* Platform level */
        ROLE_SYSTEM_ADMIN,
        /* Studio level */
        ROLE_STUDIO_ADMIN,
        ROLE_ADMIN,           /* kept for backward-compat (maps to STUDIO_ADMIN) */
        /* Employee roles */
        ROLE_MANAGER,
        ROLE_PHOTOGRAPHER,
        ROLE_VIDEOGRAPHER,
        ROLE_EDITOR,
        ROLE_ALBUM_DESIGNER,
        ROLE_ACCOUNTANT,
        ROLE_FREELANCER,
        /* Client portal */
        ROLE_CLIENT
    }
}
