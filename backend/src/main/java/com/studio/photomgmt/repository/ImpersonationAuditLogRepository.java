package com.studio.photomgmt.repository;

import com.studio.photomgmt.entity.ImpersonationAuditLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ImpersonationAuditLogRepository extends JpaRepository<ImpersonationAuditLog, Long> {

    List<ImpersonationAuditLog> findBySystemAdminIdOrderByLoginTimeDesc(Long systemAdminId);

    List<ImpersonationAuditLog> findByStudioIdOrderByLoginTimeDesc(Long studioId);
}
