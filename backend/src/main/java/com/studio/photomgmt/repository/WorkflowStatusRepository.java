package com.studio.photomgmt.repository;

import com.studio.photomgmt.entity.Order;
import com.studio.photomgmt.entity.WorkflowStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface WorkflowStatusRepository extends JpaRepository<WorkflowStatus, Long> {

    Optional<WorkflowStatus> findByOrderId(Long orderId);

    /** Bookings that still have work to do. Null studioId = every studio (SYSTEM_ADMIN). */
    @Query("""
        SELECT DISTINCT w FROM WorkflowStatus w
        JOIN FETCH w.order o
        JOIN FETCH o.client
        LEFT JOIN FETCH o.photographers
        WHERE (:studioId IS NULL OR o.studio.id = :studioId)
          AND o.status NOT IN ('DELIVERED', 'CANCELLED')
        """)
    List<WorkflowStatus> findOpenWork(Long studioId);

    @Query("""
        SELECT w FROM WorkflowStatus w
        JOIN FETCH w.order o
        JOIN FETCH o.client
        WHERE (:studioId IS NULL OR o.studio.id = :studioId)
          AND o.status = 'DELIVERED' AND w.deliveredAt >= :since
        ORDER BY w.deliveredAt DESC
        """)
    List<WorkflowStatus> findDeliveredSince(Long studioId, LocalDateTime since);

    /** Rows of [workflowId, currentStage, orderStatus]. */
    @Query("SELECT w.id, w.currentStage, o.status FROM WorkflowStatus w JOIN w.order o WHERE o.status <> 'CANCELLED'")
    List<Object[]> findStagesAndStatuses();

    @Query("SELECT o FROM Order o WHERE NOT EXISTS (SELECT 1 FROM WorkflowStatus w WHERE w.order = o)")
    List<Order> findOrdersWithoutWorkflow();
}
