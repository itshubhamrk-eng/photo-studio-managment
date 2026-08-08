package com.studio.photomgmt.dto;

import lombok.Data;

import java.time.LocalDateTime;
import java.util.Set;

public class UserDto {

    @Data
    public static class Response {
        private Long id;
        private String username;
        private String email;
        private String fullName;
        private String phone;
        private String profilePicture;
        private boolean enabled;
        private Set<String> roles;
        private LocalDateTime createdAt;
    }

    @Data
    public static class UpdateRequest {
        private String fullName;
        private String phone;
        private String email;
    }
}
