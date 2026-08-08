package com.studio.photomgmt.security;

import com.studio.photomgmt.entity.Role;
import com.studio.photomgmt.entity.User;
import com.studio.photomgmt.exception.ResourceNotFoundException;
import com.studio.photomgmt.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

/**
 * Resolves the current authenticated user's studio context.
 * All services inject this to obtain (and enforce) the studioId
 * instead of trusting a request parameter.
 */
@Component
@RequiredArgsConstructor
public class TenantContext {

    private final UserRepository userRepository;

    /** Current username from the security context. */
    public String currentUsername() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return auth != null ? auth.getName() : null;
    }

    /** Full User entity for the current request. */
    public User currentUser() {
        return userRepository.findByUsername(currentUsername())
            .orElseThrow(() -> new ResourceNotFoundException("Authenticated user not found"));
    }

    /**
     * Returns the studioId for tenant isolation.
     * SYSTEM_ADMINs have no studio (returns null — callers must handle).
     */
    public Long studioId() {
        return currentUser().getStudioId();
    }

    /** True when the caller is a SYSTEM_ADMIN (sees all studios). */
    public boolean isSystemAdmin() {
        return SecurityContextHolder.getContext().getAuthentication()
            .getAuthorities().stream()
            .anyMatch(a -> a.getAuthority().equals(Role.RoleName.ROLE_SYSTEM_ADMIN.name()));
    }

    /** True when the caller is a STUDIO_ADMIN or legacy ADMIN. */
    public boolean isStudioAdmin() {
        return SecurityContextHolder.getContext().getAuthentication()
            .getAuthorities().stream()
            .anyMatch(a -> a.getAuthority().equals(Role.RoleName.ROLE_STUDIO_ADMIN.name())
                        || a.getAuthority().equals(Role.RoleName.ROLE_ADMIN.name()));
    }

    /**
     * Returns the effective studioId for a query.
     * If studioIdParam is non-null AND caller is SYSTEM_ADMIN, use it (cross-studio).
     * Otherwise enforce the caller's own studio.
     */
    public Long resolveStudio(Long studioIdParam) {
        if (isSystemAdmin() && studioIdParam != null) return studioIdParam;
        Long own = studioId();
        if (own == null && !isSystemAdmin()) {
            throw new SecurityException("User has no associated studio");
        }
        return own;
    }
}
