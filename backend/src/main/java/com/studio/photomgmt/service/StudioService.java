package com.studio.photomgmt.service;

import com.studio.photomgmt.dto.StudioDto;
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
public class StudioService {

    private final StudioRepository   studioRepository;
    private final UserRepository     userRepository;
    private final RoleRepository     roleRepository;
    private final OrderRepository    orderRepository;
    private final EmployeeRepository employeeRepository;
    private final PasswordEncoder    passwordEncoder;
    private final TenantContext      tenant;
    private final EmailService       emailService;

    /* - List / Search - */

    @Transactional(readOnly = true)
    public PageResponse<StudioDto.Summary> getAll(int page, int size, String search) {
        var pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        var data = (search != null && !search.isBlank())
            ? studioRepository.searchStudios(search, pageable)
            : studioRepository.findAll(pageable);
        return PageResponse.from(data.map(this::toSummary));
    }

    @Transactional(readOnly = true)
    public StudioDto.Response getById(Long id) {
        return toResponse(findOwn(id));
    }

    /* - Create - */

    public StudioDto.Response create(StudioDto.CreateRequest req) {
        if (studioRepository.existsByEmail(req.getEmail())) {
            throw new DuplicateResourceException("Studio email already registered: " + req.getEmail());
        }
        if (userRepository.existsByUsername(req.getAdminUsername())) {
            throw new DuplicateResourceException("Username already taken: " + req.getAdminUsername());
        }
        if (userRepository.existsByEmail(req.getEmail())) {
            throw new DuplicateResourceException("Email already registered: " + req.getEmail());
        }

        Studio studio = Studio.builder()
            .studioName(req.getStudioName())
            .ownerName(req.getOwnerName())
            .email(req.getEmail())
            .mobile(req.getMobile())
            .address(req.getAddress())
            .city(req.getCity())
            .state(req.getState())
            .gstNumber(req.getGstNumber())
            .panNumber(req.getPanNumber())
            .subscriptionPlan(req.getSubscriptionPlan() != null
                ? req.getSubscriptionPlan() : Studio.SubscriptionPlan.PROFESSIONAL)
            .storageLimitGb(req.getStorageLimitGb() != null ? req.getStorageLimitGb() : 50)
            .createdBy(tenant.currentUsername())
            .build();

        studio = studioRepository.save(studio);

        // Auto-create the Studio Admin account
        Set<Role> roles = new HashSet<>();
        roles.add(roleRepository.findByName(Role.RoleName.ROLE_STUDIO_ADMIN)
            .orElseThrow(() -> new ResourceNotFoundException("ROLE_STUDIO_ADMIN not found in DB")));

        User admin = User.builder()
            .username(req.getAdminUsername())
            .email(req.getEmail())
            .password(passwordEncoder.encode(req.getAdminPassword()))
            .fullName(req.getOwnerName())
            .phone(req.getMobile())
            .studio(studio)
            .isStudioAdmin(true)
            .roles(roles)
            .enabled(true)
            .build();

        userRepository.save(admin);
        log.info("Created studio '{}' with admin '{}'", studio.getStudioName(), admin.getUsername());

        // Try to send credentials email (non-blocking)
        try {
            emailService.sendStudioCreatedEmail(req.getEmail(), req.getOwnerName(),
                req.getAdminUsername(), req.getAdminPassword(), studio.getStudioName());
        } catch (Exception ex) {
            log.warn("Failed to send studio-created email: {}", ex.getMessage());
        }

        StudioDto.Response resp = toResponse(studio);
        resp.setAdminUsername(req.getAdminUsername());
        resp.setAdminPassword(req.getAdminPassword()); // shown once at creation
        return resp;
    }

    /* - Update - */

    public StudioDto.Response update(Long id, StudioDto.UpdateRequest req) {
        Studio studio = findOwn(id);
        if (!tenant.isSystemAdmin()) {
            // Plan, storage and status are set by the platform, never by the studio itself
            req.setStatus(null);
            req.setSubscriptionPlan(null);
            req.setStorageLimitGb(null);
        }
        if (req.getStudioName() != null)      studio.setStudioName(req.getStudioName());
        if (req.getOwnerName()  != null)      studio.setOwnerName(req.getOwnerName());
        if (req.getEmail()      != null)      studio.setEmail(req.getEmail());
        if (req.getMobile()     != null)      studio.setMobile(req.getMobile());
        if (req.getAddress()    != null)      studio.setAddress(req.getAddress());
        if (req.getCity()       != null)      studio.setCity(req.getCity());
        if (req.getState()      != null)      studio.setState(req.getState());
        if (req.getGstNumber()  != null)      studio.setGstNumber(req.getGstNumber());
        if (req.getPanNumber()  != null)      studio.setPanNumber(req.getPanNumber());
        if (req.getStatus()     != null)      studio.setStatus(req.getStatus());
        if (req.getSubscriptionPlan() != null) studio.setSubscriptionPlan(req.getSubscriptionPlan());
        if (req.getStorageLimitGb()   != null) studio.setStorageLimitGb(req.getStorageLimitGb());
        return toResponse(studioRepository.save(studio));
    }

    /* - Status toggle - */

    public StudioDto.Response updateStatus(Long id, StudioDto.StatusUpdate req) {
        Studio studio = findById(id);
        studio.setStatus(req.getStatus());
        // Disable/enable all users in this studio when suspended/activated
        userRepository.findAll().stream()
            .filter(u -> id.equals(u.getStudioId()))
            .forEach(u -> {
                u.setEnabled(req.getStatus() == Studio.StudioStatus.ACTIVE);
                userRepository.save(u);
            });
        return toResponse(studioRepository.save(studio));
    }

    public void delete(Long id) {
        studioRepository.delete(findById(id));
    }

    /* - Helpers - */

    /** A studio admin can only open their own studio. */
    private Studio findOwn(Long id) {
        if (!tenant.isSystemAdmin() && !id.equals(tenant.studioId())) {
            throw new SecurityException("Access denied to another studio");
        }
        return findById(id);
    }

    private Studio findById(Long id) {
        return studioRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Studio", id));
    }

    private StudioDto.Response toResponse(Studio s) {
        StudioDto.Response r = new StudioDto.Response();
        r.setId(s.getId());
        r.setStudioName(s.getStudioName());
        r.setOwnerName(s.getOwnerName());
        r.setEmail(s.getEmail());
        r.setMobile(s.getMobile());
        r.setAddress(s.getAddress());
        r.setCity(s.getCity());
        r.setState(s.getState());
        r.setLogoPath(s.getLogoPath());
        r.setGstNumber(s.getGstNumber());
        r.setPanNumber(s.getPanNumber());
        r.setStatus(s.getStatus());
        r.setSubscriptionPlan(s.getSubscriptionPlan());
        r.setStorageLimitGb(s.getStorageLimitGb());
        r.setStorageUsedGb(s.getStorageUsedGb());
        r.setCreatedAt(s.getCreatedAt());
        r.setTotalEmployees(employeeRepository.countByStudioIdAndStatus(s.getId(), com.studio.photomgmt.entity.Employee.EmployeeStatus.ACTIVE));
        r.setTotalOrders(orderRepository.countByStudioId(s.getId()));
        return r;
    }

    private StudioDto.Summary toSummary(Studio s) {
        StudioDto.Summary sum = new StudioDto.Summary();
        sum.setId(s.getId());
        sum.setStudioName(s.getStudioName());
        sum.setOwnerName(s.getOwnerName());
        sum.setEmail(s.getEmail());
        sum.setMobile(s.getMobile());
        sum.setCity(s.getCity());
        sum.setStatus(s.getStatus());
        sum.setSubscriptionPlan(s.getSubscriptionPlan());
        sum.setCreatedAt(s.getCreatedAt());
        sum.setTotalEmployees(employeeRepository.countByStudioIdAndStatus(s.getId(), com.studio.photomgmt.entity.Employee.EmployeeStatus.ACTIVE));
        sum.setTotalOrders(orderRepository.countByStudioId(s.getId()));
        return sum;
    }
}
