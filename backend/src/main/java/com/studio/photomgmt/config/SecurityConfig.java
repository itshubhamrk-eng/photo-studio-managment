package com.studio.photomgmt.config;

import org.springframework.http.HttpStatus;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import com.studio.photomgmt.security.JwtAuthenticationFilter;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;
    private final UserDetailsService      userDetailsService;

    private static final String[] PUBLIC_URLS = {
        "/auth/**",
        "/files/**",
        "/v3/api-docs/**",
        "/swagger-ui/**",
        "/swagger-ui.html",
        "/actuator/health",
        "/public/website/**",
        "/public/selection/**",
        "/integrations/google-drive/callback"
    };

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
            .csrf(AbstractHttpConfigurer::disable)
            .cors(cors -> {})
            .sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            // 401 (not 403) when the login is missing or expired, so the app renews the session
            .exceptionHandling(e -> e
                .authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED))
                .accessDeniedHandler((request, response, ex) -> response.setStatus(HttpStatus.FORBIDDEN.value())))
            .authorizeHttpRequests(auth -> auth
                .requestMatchers(PUBLIC_URLS).permitAll()
                .requestMatchers(HttpMethod.GET, "/photos/preview/**").permitAll()
                /* Platform-level endpoints */
                .requestMatchers("/system-admin/**").hasRole("SYSTEM_ADMIN")
                .requestMatchers("/studios/**").hasAnyRole("SYSTEM_ADMIN", "STUDIO_ADMIN", "ADMIN")
                /* Subscription plan listing is open to authenticated users; mutations require SYSTEM_ADMIN (enforced via @PreAuthorize) */
                .requestMatchers("/subscription-plans/**").authenticated()
                /* Subscription management — system admin mutations via @PreAuthorize, studio reads authenticated */
                .requestMatchers("/subscriptions/**").authenticated()
                /* Employee management */
                .requestMatchers(HttpMethod.GET,  "/employees/**").hasAnyRole("SYSTEM_ADMIN","STUDIO_ADMIN","ADMIN","MANAGER")
                .requestMatchers(HttpMethod.POST, "/employees/**").hasAnyRole("SYSTEM_ADMIN","STUDIO_ADMIN","ADMIN","MANAGER")
                .requestMatchers(HttpMethod.PUT,  "/employees/**").hasAnyRole("SYSTEM_ADMIN","STUDIO_ADMIN","ADMIN","MANAGER")
                .requestMatchers(HttpMethod.DELETE,"/employees/**").hasAnyRole("SYSTEM_ADMIN","STUDIO_ADMIN","ADMIN")
                /* Legacy admin route */
                .requestMatchers("/admin/**").hasAnyRole("ADMIN","STUDIO_ADMIN","SYSTEM_ADMIN")
                /* Everything else requires authentication */
                .anyRequest().authenticated()
            )
            .authenticationProvider(authenticationProvider())
            .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    @Bean
    public DaoAuthenticationProvider authenticationProvider() {
        DaoAuthenticationProvider provider = new DaoAuthenticationProvider();
        provider.setUserDetailsService(userDetailsService);
        provider.setPasswordEncoder(passwordEncoder());
        return provider;
    }

    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration config) throws Exception {
        return config.getAuthenticationManager();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}
