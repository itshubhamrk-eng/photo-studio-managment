package com.studio.photomgmt.dto;

import com.studio.photomgmt.entity.Attendance;
import com.studio.photomgmt.entity.Employee;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

public class AttendanceDto {

    @Data
    public static class MarkRequest {
        @NotNull
        private Long employeeId;

        @NotNull
        private LocalDate date;

        @NotNull
        private Attendance.Status status;

        private LocalTime checkInTime;
        private LocalTime checkOutTime;
        private String notes;
    }

    @Data
    public static class Response {
        private Long id;
        private Long employeeId;
        private String employeeName;
        private String employeeCode;
        private Employee.EmployeeRole role;
        private LocalDate date;
        private Attendance.Status status;
        private LocalTime checkInTime;
        private LocalTime checkOutTime;
        private String notes;
        private String markedBy;
        private LocalDateTime createdAt;
    }

    /** One row per active employee for a given date — status is null when not yet marked. */
    @Data
    public static class RosterEntry {
        private Long attendanceId;
        private Long employeeId;
        private String employeeName;
        private String employeeCode;
        private Employee.EmployeeRole role;
        private String profilePhoto;
        private Attendance.Status status;
        private LocalTime checkInTime;
        private LocalTime checkOutTime;
        private String notes;
    }

    @Data
    public static class StatsResponse {
        private LocalDate date;
        private int totalEmployees;
        private long present;
        private long absent;
        private long halfDay;
        private long leave;
        private long holiday;
        private long unmarked;
    }
}
