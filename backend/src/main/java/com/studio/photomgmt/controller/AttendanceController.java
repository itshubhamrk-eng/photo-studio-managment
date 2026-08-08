package com.studio.photomgmt.controller;

import com.studio.photomgmt.dto.AttendanceDto;
import com.studio.photomgmt.service.AttendanceService;
import com.studio.photomgmt.util.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/attendance")
@RequiredArgsConstructor
@Tag(name = "Attendance", description = "Staff attendance tracking")
public class AttendanceController {

    private final AttendanceService attendanceService;

    @GetMapping("/roster")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN', 'STUDIO_ADMIN', 'ADMIN', 'MANAGER')")
    @Operation(summary = "Active employees for a date, merged with any marked attendance")
    public ResponseEntity<ApiResponse<List<AttendanceDto.RosterEntry>>> getRoster(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return ResponseEntity.ok(ApiResponse.success(attendanceService.getRoster(date)));
    }

    @GetMapping("/stats")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN', 'STUDIO_ADMIN', 'ADMIN', 'MANAGER')")
    @Operation(summary = "Present/absent/leave counts for a date")
    public ResponseEntity<ApiResponse<AttendanceDto.StatsResponse>> getStats(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return ResponseEntity.ok(ApiResponse.success(attendanceService.getStats(date)));
    }

    @PostMapping("/mark")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN', 'STUDIO_ADMIN', 'ADMIN', 'MANAGER')")
    @Operation(summary = "Mark (create or update) one employee's attendance for a date")
    public ResponseEntity<ApiResponse<AttendanceDto.Response>> mark(
            @Valid @RequestBody AttendanceDto.MarkRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Attendance saved", attendanceService.mark(request)));
    }

    @GetMapping("/employee/{employeeId}")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN', 'STUDIO_ADMIN', 'ADMIN', 'MANAGER')")
    @Operation(summary = "Monthly attendance for one employee")
    public ResponseEntity<ApiResponse<List<AttendanceDto.Response>>> getForEmployee(
            @PathVariable Long employeeId,
            @RequestParam int year,
            @RequestParam int month) {
        return ResponseEntity.ok(ApiResponse.success(attendanceService.getMonthlyForEmployee(employeeId, year, month)));
    }

    @GetMapping("/my")
    @Operation(summary = "Monthly attendance for the current logged-in employee")
    public ResponseEntity<ApiResponse<List<AttendanceDto.Response>>> getMy(
            @RequestParam int year,
            @RequestParam int month) {
        return ResponseEntity.ok(ApiResponse.success(attendanceService.getMyMonthly(year, month)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'STUDIO_ADMIN', 'SYSTEM_ADMIN')")
    @Operation(summary = "Unmark (delete) an attendance record")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable Long id) {
        attendanceService.delete(id);
        return ResponseEntity.ok(ApiResponse.success("Attendance record deleted", null));
    }
}
