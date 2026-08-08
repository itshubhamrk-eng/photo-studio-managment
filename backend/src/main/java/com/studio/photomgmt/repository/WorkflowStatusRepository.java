package com.studio.photomgmt.repository;

import com.studio.photomgmt.entity.WorkflowStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface WorkflowStatusRepository extends JpaRepository<WorkflowStatus, Long> {

    Optional<WorkflowStatus> findByOrderId(Long orderId);
}
