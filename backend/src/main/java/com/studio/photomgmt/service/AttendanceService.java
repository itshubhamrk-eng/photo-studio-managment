package com.studio.photomgmt.service;

import com.studio.photomgmt.dto.AttendanceDto;
import com.studio.photomgmt.entity.Attendance;
import com.studio.photomgmt.entity.Employee;
import com.studio.photomgmt.exception.ResourceNotFoundException;
import com.studio.photomgmt.repository.AttendanceRepository;
import com.studio.photomgmt.repository.EmployeeRepository;
import com.studio.photomgmt.security.TenantContext;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;
import java.util.Map;
import java.util.function.Function;

@Service
@RequiredArgsConstructor
@Transactional
public class AttendanceService {

    private final AttendanceRepository attendanceRepository;
    private final EmployeeRepository employeeRepository;
    private final TenantContext tenant;

    /** All active employees for the studio on a given date, merged with any marked attendance. */
    @Transactional(readOnly = true)
    public List<AttendanceDto.RosterEntry> getRoster(LocalDate date) {
        Long studioId = tenant.resolveStudio(null);

        List<Employee> employees = employeeRepository.findByStudioIdAndStatusOrderByNameAsc(
            studioId, Employee.EmployeeStatus.ACTIVE);

        Map<Long, Attendance> byEmployee = attendanceRepository.findByStudioIdAndDate(studioId, date).stream()
            .collect(java.util.stream.Collectors.toMap(a -> a.getEmployee().getId(), Function.identity()));

        return employees.stream().map(e -> {
            Attendance a = byEmployee.get(e.getId());
            AttendanceDto.RosterEntry r = new AttendanceDto.RosterEntry();
            r.setEmployeeId(e.getId());
            r.setEmployeeName(e.getName());
            r.setEmployeeCode(e.getEmployeeCode());
            r.setRole(e.getRole());
            r.setProfilePhoto(e.getProfilePhoto());
            if (a != null) {
                r.setAttendanceId(a.getId());
                r.setStatus(a.getStatus());
                r.setCheckInTime(a.getCheckInTime());
                r.setCheckOutTime(a.getCheckOutTime());
                r.setNotes(a.getNotes());
            }
            return r;
        }).toList();
    }

    @Transactional(readOnly = true)
    public AttendanceDto.StatsResponse getStats(LocalDate date) {
        Long studioId = tenant.resolveStudio(null);

        AttendanceDto.StatsResponse stats = new AttendanceDto.StatsResponse();
        stats.setDate(date);
        stats.setTotalEmployees(employeeRepository.findByStudioIdAndStatusOrderByNameAsc(
            studioId, Employee.EmployeeStatus.ACTIVE).size());
        stats.setPresent(attendanceRepository.countByStudioIdAndDateAndStatus(studioId, date, Attendance.Status.PRESENT));
        stats.setAbsent(attendanceRepository.countByStudioIdAndDateAndStatus(studioId, date, Attendance.Status.ABSENT));
        stats.setHalfDay(attendanceRepository.countByStudioIdAndDateAndStatus(studioId, date, Attendance.Status.HALF_DAY));
        stats.setLeave(attendanceRepository.countByStudioIdAndDateAndStatus(studioId, date, Attendance.Status.LEAVE));
        stats.setHoliday(attendanceRepository.countByStudioIdAndDateAndStatus(studioId, date, Attendance.Status.HOLIDAY));
        long marked = stats.getPresent() + stats.getAbsent() + stats.getHalfDay() + stats.getLeave() + stats.getHoliday();
        stats.setUnmarked(Math.max(0, stats.getTotalEmployees() - marked));
        return stats;
    }

    /** Create or update the attendance record for one employee on one date. */
    public AttendanceDto.Response mark(AttendanceDto.MarkRequest request) {
        Long studioId = tenant.resolveStudio(null);
        Employee employee = employeeRepository.findById(request.getEmployeeId())
            .orElseThrow(() -> new ResourceNotFoundException("Employee", request.getEmployeeId()));
        enforceStudio(studioId, employee.getStudio().getId());

        Attendance attendance = attendanceRepository
            .findByStudioIdAndEmployeeIdAndDate(studioId, employee.getId(), request.getDate())
            .orElseGet(() -> Attendance.builder()
                .studio(employee.getStudio())
                .employee(employee)
                .date(request.getDate())
                .build());

        attendance.setStatus(request.getStatus());
        attendance.setCheckInTime(request.getCheckInTime());
        attendance.setCheckOutTime(request.getCheckOutTime());
        attendance.setNotes(request.getNotes());
        attendance.setMarkedBy(tenant.currentUsername());

        return toResponse(attendanceRepository.save(attendance));
    }

    /** Monthly attendance for one employee. Endpoint is restricted to MANAGER+ roles. */
    @Transactional(readOnly = true)
    public List<AttendanceDto.Response> getMonthlyForEmployee(Long employeeId, int year, int month) {
        Long studioId = tenant.resolveStudio(null);
        Employee employee = employeeRepository.findById(employeeId)
            .orElseThrow(() -> new ResourceNotFoundException("Employee", employeeId));
        enforceStudio(studioId, employee.getStudio().getId());

        return fetchMonthly(studioId, employeeId, year, month);
    }

    /**
     * Attendance for the current logged-in employee's own record.
     * Accounts with no linked Employee (e.g. Studio Admin) simply have nothing to show —
     * that's not an error condition, so this returns an empty list rather than 404ing.
     */
    @Transactional(readOnly = true)
    public List<AttendanceDto.Response> getMyMonthly(int year, int month) {
        Long studioId = tenant.resolveStudio(null);
        return employeeRepository.findByUserId(tenant.currentUser().getId())
            .map(employee -> fetchMonthly(studioId, employee.getId(), year, month))
            .orElseGet(List::of);
    }

    public void delete(Long id) {
        Attendance attendance = attendanceRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Attendance", id));
        enforceStudio(tenant.resolveStudio(null), attendance.getStudio().getId());
        attendanceRepository.delete(attendance);
    }

    private List<AttendanceDto.Response> fetchMonthly(Long studioId, Long employeeId, int year, int month) {
        YearMonth ym = YearMonth.of(year, month);
        return attendanceRepository.findByStudioIdAndEmployeeIdAndDateBetweenOrderByDateAsc(
            studioId, employeeId, ym.atDay(1), ym.atEndOfMonth())
            .stream().map(this::toResponse).toList();
    }

    private void enforceStudio(Long callerStudioId, Long resourceStudioId) {
        if (!tenant.isSystemAdmin() && !resourceStudioId.equals(callerStudioId)) {
            throw new SecurityException("Access denied to resource from another studio");
        }
    }

    private AttendanceDto.Response toResponse(Attendance a) {
        AttendanceDto.Response r = new AttendanceDto.Response();
        r.setId(a.getId());
        r.setEmployeeId(a.getEmployee().getId());
        r.setEmployeeName(a.getEmployee().getName());
        r.setEmployeeCode(a.getEmployee().getEmployeeCode());
        r.setRole(a.getEmployee().getRole());
        r.setDate(a.getDate());
        r.setStatus(a.getStatus());
        r.setCheckInTime(a.getCheckInTime());
        r.setCheckOutTime(a.getCheckOutTime());
        r.setNotes(a.getNotes());
        r.setMarkedBy(a.getMarkedBy());
        r.setCreatedAt(a.getCreatedAt());
        return r;
    }
}
