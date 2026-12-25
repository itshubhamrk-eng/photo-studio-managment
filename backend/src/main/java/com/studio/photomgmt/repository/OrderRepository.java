package com.studio.photomgmt.repository;

import com.studio.photomgmt.entity.Order;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface OrderRepository extends JpaRepository<Order, Long> {

    Optional<Order> findByOrderNumber(String orderNumber);
    Page<Order> findByClientId(Long clientId, Pageable pageable);
    long countByClientId(Long clientId);

    /** Order numbers with the given prefix, highest first. */
    @Query("""
        SELECT o.orderNumber FROM Order o
        WHERE o.orderNumber LIKE CONCAT(:prefix, '%')
        ORDER BY LENGTH(o.orderNumber) DESC, o.orderNumber DESC
        """)
    List<String> findNumbersByPrefix(String prefix, Pageable pageable);
    List<Order> findByEventDateBetween(LocalDate start, LocalDate end);

    /* ── Tenant-scoped filters ─────────────────────────────── */

    @Query("""
        SELECT o FROM Order o
        WHERE o.studio.id = :studioId
          AND (:status    IS NULL OR o.status    = :status)
          AND (:eventType IS NULL OR o.eventType = :eventType)
          AND (:startDate IS NULL OR o.eventDate >= :startDate)
          AND (:endDate   IS NULL OR o.eventDate <= :endDate)
          AND (:clientId  IS NULL OR o.client.id = :clientId)
          AND (:search    IS NULL OR LOWER(o.orderNumber) LIKE LOWER(CONCAT('%', :search, '%'))
               OR LOWER(o.client.name) LIKE LOWER(CONCAT('%', :search, '%'))
               OR o.client.mobile LIKE CONCAT('%', :search, '%'))
        """)
    Page<Order> filterByStudio(Long studioId,
                               Order.OrderStatus status,
                               Order.EventType eventType,
                               LocalDate startDate,
                               LocalDate endDate,
                               Long clientId,
                               String search,
                               Pageable pageable);

    @Query("""
        SELECT o FROM Order o
        WHERE o.studio.id = :studioId
          AND o.eventDate BETWEEN :today AND :upcoming
          AND o.status <> 'CANCELLED'
        ORDER BY o.eventDate ASC
        """)
    List<Order> findUpcomingByStudio(Long studioId, LocalDate today, LocalDate upcoming);

    @Query("""
        SELECT COUNT(o) FROM Order o
        WHERE o.studio.id = :studioId
          AND o.status NOT IN ('DELIVERED', 'CANCELLED')
        """)
    long countActiveByStudio(Long studioId);

    @Query("""
        SELECT SUM(o.pendingAmount) FROM Order o
        WHERE o.studio.id = :studioId
          AND o.status NOT IN ('DELIVERED', 'CANCELLED')
        """)
    BigDecimal sumPendingByStudio(Long studioId);

    Page<Order> findByStudioIdAndStatus(Long studioId, Order.OrderStatus status, Pageable pageable);

    long countByStudioIdAndStatus(Long studioId, Order.OrderStatus status);

    long countByStudioId(Long studioId);

    long countByStudioIdAndEventDateAndStatusNot(Long studioId, LocalDate eventDate, Order.OrderStatus status);

    long countByEventDateAndStatusNot(LocalDate eventDate, Order.OrderStatus status);

    /* ── Platform-wide (SYSTEM_ADMIN) ──────────────────────── */

    @Query("""
        SELECT o FROM Order o
        WHERE (:status IS NULL OR o.status = :status)
          AND (:eventType IS NULL OR o.eventType = :eventType)
          AND (:startDate IS NULL OR o.eventDate >= :startDate)
          AND (:endDate   IS NULL OR o.eventDate <= :endDate)
          AND (:clientId  IS NULL OR o.client.id = :clientId)
          AND (:search    IS NULL OR LOWER(o.orderNumber) LIKE LOWER(CONCAT('%', :search, '%'))
               OR LOWER(o.client.name) LIKE LOWER(CONCAT('%', :search, '%'))
               OR o.client.mobile LIKE CONCAT('%', :search, '%'))
        """)
    Page<Order> filterOrders(Order.OrderStatus status, Order.EventType eventType,
                              LocalDate startDate, LocalDate endDate,
                              Long clientId, String search, Pageable pageable);

    @Query("SELECT o FROM Order o WHERE o.eventDate BETWEEN :today AND :upcoming AND o.status <> 'CANCELLED' ORDER BY o.eventDate ASC")
    List<Order> findUpcomingEvents(LocalDate today, LocalDate upcoming);

    @Query("SELECT COUNT(o) FROM Order o WHERE o.status NOT IN ('DELIVERED', 'CANCELLED')")
    long countActiveOrders();

    @Query("SELECT SUM(o.pendingAmount) FROM Order o WHERE o.status NOT IN ('DELIVERED', 'CANCELLED')")
    BigDecimal sumPendingPayments();

    Page<Order> findByStatus(Order.OrderStatus status, Pageable pageable);

    long countByStatus(Order.OrderStatus status);
}
