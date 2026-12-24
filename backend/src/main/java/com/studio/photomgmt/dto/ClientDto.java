package com.studio.photomgmt.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.time.LocalDateTime;

public class ClientDto {

    @Data
    public static class CreateRequest {
        @NotBlank
        private String name;

        @NotBlank
        @Pattern(regexp = "^[6-9]\\d{9}$", message = "Invalid mobile number")
        private String mobile;

        @Email
        private String email;

        private String address;
        private String city;
        private String state;
        private String pincode;
        private String notes;
    }

    @Data
    public static class UpdateRequest {
        @Size(min = 1, message = "Name is required")
        private String name;
        @Pattern(regexp = "^[6-9]\\d{9}$", message = "Invalid mobile number")
        private String mobile;
        @Email
        private String email;
        private String address;
        private String city;
        private String state;
        private String pincode;
        private String notes;
    }

    @Data
    public static class Response {
        private Long id;
        private String name;
        private String mobile;
        private String email;
        private String address;
        private String city;
        private String state;
        private String pincode;
        private String notes;
        private int totalOrders;
        private LocalDateTime createdAt;
    }
}
