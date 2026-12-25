package com.studio.photomgmt.service;

import com.studio.photomgmt.dto.AuthDto;
import com.studio.photomgmt.dto.SubscriptionDto;
import com.studio.photomgmt.entity.Role;
import com.studio.photomgmt.entity.User;
import com.studio.photomgmt.exception.BusinessException;
import com.studio.photomgmt.exception.DuplicateResourceException;
import com.studio.photomgmt.exception.ResourceNotFoundException;
import com.studio.photomgmt.repository.RoleRepository;
import com.studio.photomgmt.repository.UserRepository;
import com.studio.photomgmt.security.JwtTokenProvider;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class AuthService {

    private final AuthenticationManager authenticationManager;
    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;
    private final EmailService emailService;
    private final StudioSubscriptionService subscriptionService;

    public AuthDto.AuthResponse login(AuthDto.LoginRequest request) {
        Authentication authentication = authenticationManager.authenticate(
            new UsernamePasswordAuthenticationToken(request.getUsername(), request.getPassword())
        );
        SecurityContextHolder.getContext().setAuthentication(authentication);

        String accessToken = jwtTokenProvider.generateAccessToken(authentication);
        String refreshToken = jwtTokenProvider.generateRefreshToken(
            authentication.getName());

        User user = userRepository.findByUsername(authentication.getName())
            .orElseThrow();
        user.setRefreshToken(refreshToken);

        return buildResponse(user, accessToken, refreshToken);
    }

    public AuthDto.AuthResponse register(AuthDto.RegisterRequest request) {
        if (userRepository.existsByUsername(request.getUsername())) {
            throw new DuplicateResourceException("Username already taken: " + request.getUsername());
        }
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new DuplicateResourceException("Email already registered: " + request.getEmail());
        }

        // Public sign-up: never trust a role sent by the caller, staff roles are given by an admin
        Set<Role> roles = new HashSet<>();
        roles.add(roleRepository.findByName(Role.RoleName.ROLE_CLIENT)
            .orElseThrow(() -> new ResourceNotFoundException("Role not found")));

        User user = User.builder()
            .username(request.getUsername())
            .email(request.getEmail())
            .password(passwordEncoder.encode(request.getPassword()))
            .fullName(request.getFullName())
            .phone(request.getPhone())
            .roles(roles)
            .enabled(true)
            .build();

        userRepository.save(user);
        log.info("Registered new user: {}", user.getUsername());

        return login(new AuthDto.LoginRequest() {{
            setUsername(request.getUsername());
            setPassword(request.getPassword());
        }});
    }

    public AuthDto.AuthResponse refreshToken(AuthDto.RefreshTokenRequest request) {
        String refreshToken = request.getRefreshToken();
        if (!jwtTokenProvider.validateToken(refreshToken)) {
            throw new BusinessException("Invalid or expired refresh token");
        }
        String username = jwtTokenProvider.getUsernameFromToken(refreshToken);
        User user = userRepository.findByUsername(username)
            .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        if (!refreshToken.equals(user.getRefreshToken())) {
            throw new BusinessException("Refresh token mismatch");
        }

        String newAccessToken = jwtTokenProvider.generateAccessToken(username);
        String newRefreshToken = jwtTokenProvider.generateRefreshToken(username);
        user.setRefreshToken(newRefreshToken);

        return buildResponse(user, newAccessToken, newRefreshToken);
    }

    public void forgotPassword(AuthDto.ForgotPasswordRequest request) {
        // Same answer whether or not the address is registered, so accounts cannot be guessed
        userRepository.findByEmail(request.getEmail()).ifPresent(user -> {
            String token = UUID.randomUUID().toString();
            user.setPasswordResetToken(token);
            user.setPasswordResetExpiry(LocalDateTime.now().plusHours(1));
            userRepository.save(user);
            emailService.sendPasswordResetEmail(user.getEmail(), user.getFullName(), token);
        });
    }

    public void resetPassword(AuthDto.ResetPasswordRequest request) {
        User user = userRepository.findByPasswordResetToken(request.getToken())
            .orElseThrow(() -> new BusinessException("Invalid or expired password reset token"));

        if (user.getPasswordResetExpiry().isBefore(LocalDateTime.now())) {
            throw new BusinessException("Password reset token has expired");
        }

        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        user.setPasswordResetToken(null);
        user.setPasswordResetExpiry(null);
        userRepository.save(user);
    }

    public void changePassword(String username, AuthDto.ChangePasswordRequest request) {
        User user = userRepository.findByUsername(username)
            .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        if (!passwordEncoder.matches(request.getCurrentPassword(), user.getPassword())) {
            throw new BusinessException("Current password is incorrect");
        }
        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);
    }

    /** Session details for login and token refresh alike, so a refreshed session keeps its roles and studio. */
    private AuthDto.AuthResponse buildResponse(User user, String accessToken, String refreshToken) {
        Set<String> roles = user.getRoles().stream()
            .map(role -> role.getName().name())
            .collect(Collectors.toSet());

        AuthDto.AuthResponse response = new AuthDto.AuthResponse();
        response.setAccessToken(accessToken);
        response.setRefreshToken(refreshToken);
        response.setUserId(user.getId());
        response.setUsername(user.getUsername());
        response.setEmail(user.getEmail());
        response.setFullName(user.getFullName());
        response.setRoles(roles);

        /* Multi-tenant context */
        if (user.getStudio() != null) {
            response.setStudioId(user.getStudio().getId());
            response.setStudioName(user.getStudio().getStudioName());

            /* Subscription context — attach for studio users so frontend can act immediately */
            try {
                SubscriptionDto.SubscriptionStatusInfo subInfo =
                    subscriptionService.getStatusInfo(user.getStudio().getId());
                response.setSubscriptionStatus(subInfo.getStatus());
                response.setSubscriptionPlan(subInfo.getPlanName());
                response.setSubscriptionExpiry(
                    subInfo.getExpiryDate() != null ? subInfo.getExpiryDate().toString() : null);
                response.setSubscriptionDaysLeft(subInfo.getDaysRemaining());
                response.setShowTrialBanner(subInfo.isShowTrialBanner());
                response.setShowExpiryWarning(subInfo.isShowExpiryWarning());
                response.setSubscriptionBlocked(subInfo.isAccessBlocked());
            } catch (Exception e) {
                log.warn("Could not load subscription status for studio {}: {}", user.getStudio().getId(), e.getMessage());
            }
        }
        response.setSystemAdmin(roles.contains("ROLE_SYSTEM_ADMIN"));
        response.setStudioAdmin(
            roles.contains("ROLE_STUDIO_ADMIN") || roles.contains("ROLE_ADMIN"));

        return response;
    }
}
