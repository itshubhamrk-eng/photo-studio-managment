package com.studio.photomgmt.service;

import com.studio.photomgmt.exception.BusinessException;
import com.studio.photomgmt.dto.EmployeeDto;
import com.studio.photomgmt.entity.Employee;
import com.studio.photomgmt.entity.Role;
import com.studio.photomgmt.entity.Studio;
import com.studio.photomgmt.entity.User;
import com.studio.photomgmt.exception.DuplicateResourceException;
import com.studio.photomgmt.exception.ResourceNotFoundException;
import com.studio.photomgmt.repository.*;
import com.studio.photomgmt.security.TenantContext;
import com.studio.photomgmt.util.PageResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.Set;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class EmployeeService {

    private final EmployeeRepository employeeRepository;
    private final StudioRepository   studioRepository;
    private final UserRepository     userRepository;
    private final RoleRepository     roleRepository;
    private final PasswordEncoder    passwordEncoder;
    private final TenantContext      tenant;
    private final EmailService       emailService;

    /* - List - */

    @Transactional(readOnly = true)
    public PageResponse<EmployeeDto.Response> getAll(int page, int size,
                                                      String search, Employee.EmployeeStatus status) {
        Long studioId = tenant.resolveStudio(null);
        var pageable  = PageRequest.of(page, size, Sort.by("createdAt").descending());

        var data = (search != null && !search.isBlank())
            ? employeeRepository.searchByStudio(studioId, search, pageable)
            : (status != null)
                ? employeeRepository.findByStudioIdAndStatus(studioId, status, pageable)
                : employeeRepository.findByStudioId(studioId, pageable);

        return PageResponse.from(data.map(this::toResponse));
    }

    @Transactional(readOnly = true)
    public EmployeeDto.Response getById(Long id) {
        return toResponse(findById(id));
    }

    /* - Create - */

    public EmployeeDto.Response create(EmployeeDto.CreateRequest req) {
        Long studioId = tenant.resolveStudio(null);
        Studio studio = studioRepository.findById(studioId)
            .orElseThrow(() -> new ResourceNotFoundException("Studio", studioId));

        if (employeeRepository.existsByEmailAndStudioId(req.getEmail(), studioId)) {
            throw new DuplicateResourceException("Employee with email " + req.getEmail() + " already exists");
        }

        String code = generateEmployeeCode(studio, req.getRole());

        // Optionally create a User account
        User userAccount = null;
        if (req.getUsername() != null && !req.getUsername().isBlank()) {
            if (userRepository.existsByUsername(req.getUsername())) {
                throw new DuplicateResourceException("Username already taken: " + req.getUsername());
            }

            if (userRepository.existsByEmail(req.getEmail())) {
                throw new DuplicateResourceException("Email already registered: " + req.getEmail());
            }
            if (req.getPassword() == null || req.getPassword().length() < 6) {
                throw new BusinessException("Password must be at least 6 characters");
            }

            Role.RoleName roleName = mapEmployeeRoleToUserRole(req.getRole());
            Set<Role> roles = new HashSet<>();
            roles.add(roleRepository.findByName(roleName)
                .orElseThrow(() -> new ResourceNotFoundException("Role not found: " + roleName)));

            userAccount = User.builder()
                .username(req.getUsername())
                .email(req.getEmail())
                .password(passwordEncoder.encode(req.getPassword()))
                .fullName(req.getName())
                .phone(req.getMobile())
                .studio(studio)
                .roles(roles)
                .enabled(true)
                .build();
            userAccount = userRepository.save(userAccount);

            // Send welcome email
            try {
                emailService.sendEmployeeWelcomeEmail(req.getEmail(), req.getName(),
                    req.getUsername(), req.getPassword(), studio.getStudioName());
            } catch (Exception ex) {
                log.warn("Welcome email not sent: {}", ex.getMessage());
            }
        }

        Employee employee = Employee.builder()
            .studio(studio)
            .user(userAccount)
            .employeeCode(code)
            .name(req.getName())
            .mobile(req.getMobile())
            .email(req.getEmail())
            .role(req.getRole())
            .joiningDate(req.getJoiningDate())
            .salary(req.getSalary())
            .notes(req.getNotes())
            .createdBy(tenant.currentUsername())
            .build();

        return toResponse(employeeRepository.save(employee));
    }

    /* - Update - */

    public EmployeeDto.Response update(Long id, EmployeeDto.UpdateRequest req) {
        Employee emp = findById(id);
        if (req.getName()        != null) emp.setName(req.getName());
        if (req.getMobile()      != null) emp.setMobile(req.getMobile());
        if (req.getEmail()       != null) emp.setEmail(req.getEmail());
        if (req.getRole() != null && req.getRole() != emp.getRole()) {
            emp.setRole(req.getRole());
            // Access follows the job: keep the login's role in step
            if (emp.getUser() != null) {
                Role.RoleName roleName = mapEmployeeRoleToUserRole(req.getRole());
                emp.getUser().setRoles(new HashSet<>(Set.of(roleRepository.findByName(roleName)
                    .orElseThrow(() -> new ResourceNotFoundException("Role not found: " + roleName)))));
                userRepository.save(emp.getUser());
            }
        }
        if (req.getJoiningDate() != null) emp.setJoiningDate(req.getJoiningDate());
        if (req.getSalary()      != null) emp.setSalary(req.getSalary());
        if (req.getNotes()       != null) emp.setNotes(req.getNotes());
        if (req.getStatus()      != null) {
            emp.setStatus(req.getStatus());
            // Mirror to User account
            if (emp.getUser() != null) {
                emp.getUser().setEnabled(req.getStatus() == Employee.EmployeeStatus.ACTIVE);
                userRepository.save(emp.getUser());
            }
        }
        return toResponse(employeeRepository.save(emp));
    }

    public void delete(Long id) {
        Employee emp = findById(id);
        emp.setStatus(Employee.EmployeeStatus.INACTIVE);
        if (emp.getUser() != null) {
            emp.getUser().setEnabled(false);
            userRepository.save(emp.getUser());
        }
        employeeRepository.save(emp);
    }

    /* - Helpers - */

    private Employee findById(Long id) {
        Employee emp = employeeRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Employee", id));
        // Enforce studio isolation for non-system-admins
        if (!tenant.isSystemAdmin()) {
            Long studioId = tenant.studioId();
            if (studioId != null && !studioId.equals(emp.getStudio().getId())) {
                throw new SecurityException("Access denied to employee from another studio");
            }
        }
        return emp;
    }

    private String generateEmployeeCode(Studio studio, Employee.EmployeeRole role) {
        String prefix = studio.getStudioName().replaceAll("[^A-Za-z]", "").toUpperCase();
        prefix = prefix.length() >= 3 ? prefix.substring(0, 3) : prefix;
        String roleCode = role.name().substring(0, 2).toUpperCase();
        long count = employeeRepository.countByStudioIdAndStatus(studio.getId(), Employee.EmployeeStatus.ACTIVE) + 1;
        // Codes are unique across the platform, and staff may have left since the last one was issued
        String base = prefix + "-" + roleCode + "-";
        while (employeeRepository.findByEmployeeCode(base + String.format("%04d", count)).isPresent()) count++;
        return base + String.format("%04d", count);
    }

    private Role.RoleName mapEmployeeRoleToUserRole(Employee.EmployeeRole role) {
        return switch (role) {
            case MANAGER        -> Role.RoleName.ROLE_MANAGER;
            case PHOTOGRAPHER   -> Role.RoleName.ROLE_PHOTOGRAPHER;
            case VIDEOGRAPHER   -> Role.RoleName.ROLE_VIDEOGRAPHER;
            case EDITOR         -> Role.RoleName.ROLE_EDITOR;
            case ALBUM_DESIGNER -> Role.RoleName.ROLE_ALBUM_DESIGNER;
            case ACCOUNTANT     -> Role.RoleName.ROLE_ACCOUNTANT;
            case FREELANCER     -> Role.RoleName.ROLE_FREELANCER;
        };
    }

    private EmployeeDto.Response toResponse(Employee e) {
        EmployeeDto.Response r = new EmployeeDto.Response();
        r.setId(e.getId());
        r.setStudioId(e.getStudio().getId());
        r.setStudioName(e.getStudio().getStudioName());
        r.setEmployeeCode(e.getEmployeeCode());
        r.setName(e.getName());
        r.setMobile(e.getMobile());
        r.setEmail(e.getEmail());
        r.setRole(e.getRole());
        r.setProfilePhoto(e.getProfilePhoto());
        r.setJoiningDate(e.getJoiningDate());
        r.setSalary(e.getSalary());
        r.setStatus(e.getStatus());
        r.setNotes(e.getNotes());
        r.setCreatedAt(e.getCreatedAt());
        if (e.getUser() != null) {
            r.setUserId(e.getUser().getId());
            r.setUsername(e.getUser().getUsername());
        }
        return r;
    }
}
