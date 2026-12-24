package com.studio.photomgmt.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.studio.photomgmt.dto.AuthDto;
import com.studio.photomgmt.dto.StudioDto;
import com.studio.photomgmt.entity.Role;
import com.studio.photomgmt.entity.Studio;
import com.studio.photomgmt.entity.User;
import com.studio.photomgmt.repository.*;
import com.studio.photomgmt.security.JwtTokenProvider;
import com.studio.photomgmt.security.TenantContext;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;

@DataJpaTest(properties = "spring.jpa.properties.hibernate.dialect=org.hibernate.dialect.H2Dialect")
@Import({AuthService.class, StudioService.class})
class AccountAccessTest {

    @Autowired AuthService authService;
    @Autowired StudioService studioService;
    @Autowired StudioRepository studios;
    @Autowired UserRepository users;
    @Autowired RoleRepository roles;
    @MockBean TenantContext tenant;
    @MockBean AuthenticationManager authenticationManager;
    @MockBean PasswordEncoder passwordEncoder;
    @MockBean JwtTokenProvider jwt;
    @MockBean EmailService emailService;
    @MockBean StudioSubscriptionService subscriptionService;

    @BeforeEach
    void setUp() {
        roles.save(Role.builder().name(Role.RoleName.ROLE_CLIENT).build());
        roles.save(Role.builder().name(Role.RoleName.ROLE_SYSTEM_ADMIN).build());
        when(passwordEncoder.encode(any())).thenReturn("x");
        when(jwt.generateRefreshToken(anyString())).thenReturn("refresh");
        when(authenticationManager.authenticate(any()))
            .thenAnswer(call -> new UsernamePasswordAuthenticationToken("newuser", null));
    }

    @Test
    void publicSignUpCannotAskForARole() throws Exception {
        AuthDto.RegisterRequest request = new ObjectMapper()
            .configure(com.fasterxml.jackson.databind.DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES, false)
            .readValue("""
                {"username":"newuser","email":"n@example.com","password":"secret1","fullName":"N","roles":["SYSTEM_ADMIN"]}
                """, AuthDto.RegisterRequest.class);

        assertThat(authService.register(request).getRoles()).containsExactly("ROLE_CLIENT");
    }

    @Test
    void refreshedSessionKeepsRolesAndStudio() {
        Studio studio = studios.save(studio("a"));
        users.save(User.builder().username("staff").email("s@example.com").password("x").fullName("S").studio(studio)
            .roles(java.util.Set.of(roles.findByName(Role.RoleName.ROLE_CLIENT).orElseThrow()))
            .refreshToken("old").enabled(true).build());
        when(jwt.validateToken("old")).thenReturn(true);
        when(jwt.getUsernameFromToken("old")).thenReturn("staff");
        AuthDto.RefreshTokenRequest request = new AuthDto.RefreshTokenRequest();
        request.setRefreshToken("old");

        AuthDto.AuthResponse response = authService.refreshToken(request);
        assertThat(response.getRoles()).containsExactly("ROLE_CLIENT");
        assertThat(response.getStudioId()).isEqualTo(studio.getId());
    }

    @Test
    void studioAdminIsLimitedToOwnStudioAndCannotChangePlan() {
        Studio own = studios.save(studio("a"));
        Studio other = studios.save(studio("b"));
        when(tenant.studioId()).thenReturn(own.getId());
        StudioDto.UpdateRequest request = new StudioDto.UpdateRequest();
        request.setCity("Pune");
        request.setSubscriptionPlan(Studio.SubscriptionPlan.ENTERPRISE);

        assertThatThrownBy(() -> studioService.getById(other.getId())).isInstanceOf(SecurityException.class);
        assertThatThrownBy(() -> studioService.update(other.getId(), request)).isInstanceOf(SecurityException.class);
        StudioDto.Response updated = studioService.update(own.getId(), request);
        assertThat(updated.getCity()).isEqualTo("Pune");
        assertThat(updated.getSubscriptionPlan()).isEqualTo(Studio.SubscriptionPlan.BASIC);
    }

    private static Studio studio(String key) {
        return Studio.builder().studioName(key).ownerName("O").email(key + "@example.com").mobile("9000000000")
            .subscriptionPlan(Studio.SubscriptionPlan.BASIC).build();
    }
}
