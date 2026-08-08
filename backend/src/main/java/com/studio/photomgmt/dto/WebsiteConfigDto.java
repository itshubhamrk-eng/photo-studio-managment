package com.studio.photomgmt.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.Data;

import java.time.LocalDateTime;

public class WebsiteConfigDto {

    @Data
    public static class SaveRequest {
        @NotBlank
        @Pattern(regexp = "^[a-z0-9-]{3,100}$", message = "Slug must be lowercase letters, numbers and hyphens (3-100 chars)")
        private String slug;

        private String tagline;
        private String aboutText;
        private String heroImagePath;
        private String city;
        private String whatsappNumber;
        private String instagramUrl;
        private String facebookUrl;
        private String youtubeUrl;
        private String servicesText;
        private boolean published;
    }

    @Data
    public static class Response {
        private Long id;
        private Long studioId;
        private String studioName;
        private String slug;
        private String tagline;
        private String aboutText;
        private String heroImagePath;
        private String city;
        private String whatsappNumber;
        private String instagramUrl;
        private String facebookUrl;
        private String youtubeUrl;
        private String servicesText;
        private boolean published;
        private String websiteUrl;
        private LocalDateTime createdAt;
        private LocalDateTime updatedAt;
    }

    /** Safe subset returned to anonymous visitors. */
    @Data
    public static class PublicResponse {
        private String studioName;
        private String ownerName;
        private String logoPath;
        private String slug;
        private String tagline;
        private String aboutText;
        private String heroImagePath;
        private String city;
        private String whatsappNumber;
        private String instagramUrl;
        private String facebookUrl;
        private String youtubeUrl;
        private String servicesText;
        private String email;
        private String mobile;
    }
}
