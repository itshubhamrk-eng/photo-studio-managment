package com.studio.photomgmt.dto;

import lombok.Data;

import java.time.LocalDateTime;

public class ImpersonationDto {

    @Data
    public static class ImpersonateResponse {
        private String        impersonationToken;
        private Long          auditId;
        private Long          studioId;
        private String        studioName;
        private String        studioAdminUsername;
        private String        studioAdminFullName;
        private String        studioAdminEmail;
        private Long           studioAdminUserId;
        private LocalDateTime loginTime;

        /* Subscription context — mirrors AuthDto.AuthResponse so subscriptionGuard
           evaluates the impersonated studio's actual plan, not the system admin's. */
        private String        subscriptionStatus;
        private String        subscriptionPlan;
        private String        subscriptionExpiry;
        private Integer       subscriptionDaysLeft;
        private boolean       showTrialBanner;
        private boolean       showExpiryWarning;
        private boolean       subscriptionBlocked;
    }
}
