package com.studio.photomgmt.dto;

import com.studio.photomgmt.entity.Employee;
import jakarta.validation.constraints.*;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

public class EmployeeDto {

    @Data
    public static class CreateRequest {
        @NotBlank @Size(max = 100)
        private String name;

        @NotBlank @Size(max = 20)
        private String mobile;

        @NotBlank @Email @Size(max = 100)
        private String email;

        @NotNull
        private Employee.EmployeeRole role;

        private LocalDate joiningDate;

        @DecimalMin("0")
        private BigDecimal salary;

        private String notes;

        /* Optional: create a login account for this employee */
        private String username;
        private String password;
    }

    @Data
    public static class UpdateRequest {
        @Size(max = 100)  private String name;
        @Size(max = 20)   private String mobile;
        @Email @Size(max = 100) private String email;
        private Employee.EmployeeRole role;
        private LocalDate joiningDate;
        @DecimalMin("0") private BigDecimal salary;
        private String notes;
        private Employee.EmployeeStatus status;
    }

    @Data
    public static class Response {
        private Long id;
        private Long studioId;
        private String studioName;
        private String employeeCode;
        private String name;
        private String mobile;
        private String email;
        private Employee.EmployeeRole role;
        private String profilePhoto;
        private LocalDate joiningDate;
        private BigDecimal salary;
        private Employee.EmployeeStatus status;
        private String notes;
        private Long userId;
        private String username;
        private LocalDateTime createdAt;
    }
}
