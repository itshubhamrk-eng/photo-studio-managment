package com.studio.photomgmt.security;

import com.studio.photomgmt.entity.Role;
import com.studio.photomgmt.entity.User;
import com.studio.photomgmt.exception.ResourceNotFoundException;
import com.studio.photomgmt.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

import java.util.Set;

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
     * SYSTEM_ADMINs have no studio (returns null, meaning "all studios" to callers). Anyone else
     * without a studio, such as a public sign-up, is refused here: null would let them see everything.
     */
    public Long studioId() {
        Long own = currentUser().getStudioId();
        if (own == null && !isSystemAdmin()) {
            throw new SecurityException("User has no associated studio");
        }
        return own;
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

    /** True when the caller may see the studio's money figures. */
    public boolean canSeeFinance() {
        Set<String> finance = Set.of("ROLE_SYSTEM_ADMIN", "ROLE_STUDIO_ADMIN", "ROLE_ADMIN",
            "ROLE_MANAGER", "ROLE_ACCOUNTANT");
        return SecurityContextHolder.getContext().getAuthentication()
            .getAuthorities().stream()
            .anyMatch(a -> finance.contains(a.getAuthority()));
    }

    /**
     * Returns the effective studioId for a query.
     * If studioIdParam is non-null AND caller is SYSTEM_ADMIN, use it (cross-studio).
     * Otherwise enforce the caller's own studio.
     */
    public Long resolveStudio(Long studioIdParam) {
        if (isSystemAdmin() && studioIdParam != null) return studioIdParam;
        return studioId();
    }

    /** True when the caller is a customer using the client portal, not studio staff. */
    public boolean isClient() {
        return SecurityContextHolder.getContext().getAuthentication().getAuthorities().stream()
            .anyMatch(a -> a.getAuthority().equals(Role.RoleName.ROLE_CLIENT.name()));
    }

    /** True when the caller runs the studio's work: assigns tasks, moves bookings back, delivers. */
    public boolean canManageWork() {
        return isSystemAdmin() || isStudioAdmin()
            || SecurityContextHolder.getContext().getAuthentication().getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals(Role.RoleName.ROLE_MANAGER.name()));
    }
}
