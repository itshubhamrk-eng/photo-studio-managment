package com.studio.photomgmt.service;

import com.studio.photomgmt.dto.ImpersonationDto;
import com.studio.photomgmt.entity.ImpersonationAuditLog;
import com.studio.photomgmt.entity.Studio;
import com.studio.photomgmt.entity.User;
import com.studio.photomgmt.exception.BusinessException;
import com.studio.photomgmt.exception.ResourceNotFoundException;
import com.studio.photomgmt.repository.ImpersonationAuditLogRepository;
import com.studio.photomgmt.repository.StudioRepository;
import com.studio.photomgmt.repository.UserRepository;
import com.studio.photomgmt.security.JwtTokenProvider;
import com.studio.photomgmt.security.TenantContext;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class ImpersonationService {

    private final TenantContext                 tenantContext;
    private final StudioRepository              studioRepository;
    private final UserRepository                userRepository;
    private final ImpersonationAuditLogRepository auditRepo;
    private final JwtTokenProvider              jwtTokenProvider;
    private final StudioSubscriptionService      subscriptionService;

    public ImpersonationDto.ImpersonateResponse impersonate(Long studioId, HttpServletRequest request) {
        User admin = tenantContext.currentUser();

        Studio studio = studioRepository.findById(studioId)
            .orElseThrow(() -> new ResourceNotFoundException("Studio not found: " + studioId));

        if (studio.getStatus() == Studio.StudioStatus.INACTIVE) {
            throw new BusinessException("Cannot impersonate an inactive studio");
        }

        // Prefer the explicit isStudioAdmin flag; fall back to role-based lookup
        User studioAdmin = userRepository.findFirstByStudio_IdAndIsStudioAdminTrue(studioId)
            .or(() -> {
                List<User> admins = userRepository.findStudioAdminUsers(studioId);
                return admins.isEmpty() ? java.util.Optional.empty() : java.util.Optional.of(admins.get(0));
            })
            .orElseThrow(() -> new ResourceNotFoundException(
                "No admin user found for studio: " + studio.getStudioName()));

        ImpersonationAuditLog auditLog = auditRepo.save(
            ImpersonationAuditLog.builder()
                .systemAdminId(admin.getId())
                .systemAdminUsername(admin.getUsername())
                .studioId(studioId)
                .studioName(studio.getStudioName())
                .adminUserId(studioAdmin.getId())
                .adminUsername(studioAdmin.getUsername())
                .ipAddress(resolveClientIp(request))
                .loginTime(LocalDateTime.now())
                .build()
        );

        String token = jwtTokenProvider.generateImpersonationToken(
            studioAdmin.getUsername(), admin.getId(), studioId, auditLog.getId()
        );

        log.warn("IMPERSONATION START — admin='{}' studio='{}' auditId={}",
            admin.getUsername(), studio.getStudioName(), auditLog.getId());

        ImpersonationDto.ImpersonateResponse resp = new ImpersonationDto.ImpersonateResponse();
        resp.setImpersonationToken(token);
        resp.setAuditId(auditLog.getId());
        resp.setStudioId(studioId);
        resp.setStudioName(studio.getStudioName());
        resp.setStudioAdminUsername(studioAdmin.getUsername());
        resp.setStudioAdminFullName(studioAdmin.getFullName());
        resp.setStudioAdminEmail(studioAdmin.getEmail());
        resp.setStudioAdminUserId(studioAdmin.getId());
        resp.setLoginTime(auditLog.getLoginTime());

        try {
            var subInfo = subscriptionService.getStatusInfo(studioId);
            resp.setSubscriptionStatus(subInfo.getStatus());
            resp.setSubscriptionPlan(subInfo.getPlanName());
            resp.setSubscriptionExpiry(
                subInfo.getExpiryDate() != null ? subInfo.getExpiryDate().toString() : null);
            resp.setSubscriptionDaysLeft(subInfo.getDaysRemaining());
            resp.setShowTrialBanner(subInfo.isShowTrialBanner());
            resp.setShowExpiryWarning(subInfo.isShowExpiryWarning());
            resp.setSubscriptionBlocked(subInfo.isAccessBlocked());
        } catch (Exception e) {
            log.warn("Could not load subscription status for studio {}: {}", studioId, e.getMessage());
        }

        return resp;
    }

    public void exitImpersonation(Long auditId) {
        ImpersonationAuditLog entry = auditRepo.findById(auditId)
            .orElseThrow(() -> new ResourceNotFoundException("Audit log not found: " + auditId));
        entry.setLogoutTime(LocalDateTime.now());
        auditRepo.save(entry);
        log.warn("IMPERSONATION END — auditId={} studio='{}'", auditId, entry.getStudioName());
    }

    private String resolveClientIp(HttpServletRequest request) {
        String xff = request.getHeader("X-Forwarded-For");
        if (StringUtils.hasText(xff)) return xff.split(",")[0].trim();
        return request.getRemoteAddr();
    }
}
