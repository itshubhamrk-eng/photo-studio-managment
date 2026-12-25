package com.studio.photomgmt.security;

import com.studio.photomgmt.entity.User;
import com.studio.photomgmt.repository.UserRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class TenantContextTest {

    private final UserRepository users = mock(UserRepository.class);
    private final TenantContext tenant = new TenantContext(users);

    @AfterEach
    void clear() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void onlySystemAdminMayBeWithoutAStudio() {
        when(users.findByUsername(any())).thenReturn(Optional.of(new User()));

        signInAs("ROLE_SYSTEM_ADMIN");
        assertThat(tenant.studioId()).isNull();

        signInAs("ROLE_CLIENT");
        assertThatThrownBy(tenant::studioId).isInstanceOf(SecurityException.class);
        assertThatThrownBy(() -> tenant.resolveStudio(1L)).isInstanceOf(SecurityException.class);
    }

    private static void signInAs(String role) {
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken(
            "someone", null, AuthorityUtils.createAuthorityList(role)));
    }
}
