package com.studio.photomgmt.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.util.Set;

public class AuthDto {

    @Data
    public static class LoginRequest {
        @NotBlank
        private String username;

        @NotBlank
        private String password;
    }

    @Data
    public static class RegisterRequest {
        @NotBlank @Size(min = 3, max = 50)
        private String username;

        @NotBlank @Email
        private String email;

        @NotBlank @Size(min = 6)
        private String password;

        @NotBlank
        private String fullName;

        private String phone;

        private Set<String> roles;
    }

    @Data
    public static class AuthResponse {
        private String accessToken;
        private String refreshToken;
        private String tokenType = "Bearer";
        private Long   userId;
        private String username;
        private String email;
        private String fullName;
        private Set<String> roles;
        /* Multi-tenant context — null for SYSTEM_ADMIN */
        private Long   studioId;
        private String studioName;
        private boolean isSystemAdmin;
        private boolean isStudioAdmin;
        /* Subscription context — populated for STUDIO_ADMIN on login */
        private String  subscriptionStatus;   // ACTIVE | TRIAL | EXPIRED | SUSPENDED | NONE
        private String  subscriptionPlan;
        private String  subscriptionExpiry;   // ISO date string
        private Integer subscriptionDaysLeft;
        private boolean showTrialBanner;
        private boolean showExpiryWarning;
        private boolean subscriptionBlocked;
    }

    @Data
    public static class RefreshTokenRequest {
        @NotBlank
        private String refreshToken;
    }

    @Data
    public static class ForgotPasswordRequest {
        @NotBlank @Email
        private String email;
    }

    @Data
    public static class ResetPasswordRequest {
        @NotBlank
        private String token;

        @NotBlank @Size(min = 6)
        private String newPassword;
    }

    @Data
    public static class ChangePasswordRequest {
        @NotBlank
        private String currentPassword;

        @NotBlank @Size(min = 6)
        private String newPassword;
    }
}
