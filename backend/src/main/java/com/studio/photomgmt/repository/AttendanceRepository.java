package com.studio.photomgmt.repository;

import com.studio.photomgmt.entity.Attendance;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface AttendanceRepository extends JpaRepository<Attendance, Long> {

    Optional<Attendance> findByStudioIdAndEmployeeIdAndDate(Long studioId, Long employeeId, LocalDate date);

    List<Attendance> findByStudioIdAndDate(Long studioId, LocalDate date);

    List<Attendance> findByStudioIdAndEmployeeIdAndDateBetweenOrderByDateAsc(
        Long studioId, Long employeeId, LocalDate start, LocalDate end);

    long countByStudioIdAndDateAndStatus(Long studioId, LocalDate date, Attendance.Status status);
}
