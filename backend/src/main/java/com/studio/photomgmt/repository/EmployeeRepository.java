package com.studio.photomgmt.repository;

import com.studio.photomgmt.entity.Employee;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface EmployeeRepository extends JpaRepository<Employee, Long> {

    Page<Employee> findByStudioId(Long studioId, Pageable pageable);

    Page<Employee> findByStudioIdAndStatus(Long studioId, Employee.EmployeeStatus status, Pageable pageable);

    List<Employee> findByStudioIdAndStatusOrderByNameAsc(Long studioId, Employee.EmployeeStatus status);

    Optional<Employee> findByEmployeeCode(String employeeCode);

    boolean existsByEmployeeCodeAndStudioId(String employeeCode, Long studioId);

    boolean existsByEmailAndStudioId(String email, Long studioId);

    long countByStudioIdAndStatus(Long studioId, Employee.EmployeeStatus status);

    long countByStudioIdAndStatusAndRole(Long studioId, Employee.EmployeeStatus status, Employee.EmployeeRole role);

    @Query("""
        SELECT e FROM Employee e
        WHERE e.studio.id = :studioId
          AND (:search IS NULL OR :search = ''
               OR LOWER(e.name)  LIKE LOWER(CONCAT('%', :search, '%'))
               OR LOWER(e.email) LIKE LOWER(CONCAT('%', :search, '%'))
               OR e.mobile LIKE CONCAT('%', :search, '%'))
        """)
    Page<Employee> searchByStudio(Long studioId, String search, Pageable pageable);

    Optional<Employee> findByUserId(Long userId);
}
