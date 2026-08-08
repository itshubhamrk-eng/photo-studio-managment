package com.studio.photomgmt.repository;

import com.studio.photomgmt.entity.Payment;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Repository
public interface PaymentRepository extends JpaRepository<Payment, Long> {

    List<Payment> findByOrderId(Long orderId);
    List<Payment> findByStatusAndDueDateBefore(Payment.PaymentStatus status, LocalDate date);

    @Query("SELECT SUM(p.amount) FROM Payment p WHERE p.order.id = :orderId AND p.status = 'PAID'")
    BigDecimal sumPaidAmountByOrder(Long orderId);

    /* ── Tenant-scoped ─────────────────────────────────────── */

    @Query("""
        SELECT p FROM Payment p
        WHERE p.order.studio.id = :studioId
          AND p.status = 'PENDING' AND p.dueDate <= :date
        ORDER BY p.dueDate ASC
        """)
    List<Payment> findOverdueByStudio(Long studioId, LocalDate date);

    @Query("""
        SELECT p FROM Payment p
        WHERE p.order.studio.id = :studioId
          AND p.dueDate BETWEEN :start AND :end
          AND p.status = 'PENDING'
        """)
    List<Payment> findUpcomingByStudio(Long studioId, LocalDate start, LocalDate end);

    @Query("SELECT p FROM Payment p WHERE p.order.studio.id = :studioId ORDER BY p.createdAt DESC")
    List<Payment> findRecentByStudio(Long studioId, Pageable pageable);

    @Query(value = """
        SELECT SUM(p.amount) FROM payments p
        JOIN orders o ON p.order_id = o.id
        WHERE p.status = 'PAID'
          AND o.studio_id = :studioId
          AND MONTH(p.payment_date) = :month
          AND YEAR(p.payment_date)  = :year
        """, nativeQuery = true)
    BigDecimal sumMonthlyRevenueByStudio(Long studioId, int month, int year);

    /* ── Platform-wide (SYSTEM_ADMIN) ──────────────────────── */

    @Query("""
        SELECT p FROM Payment p
        WHERE p.status = 'PENDING' AND p.dueDate <= :date
        ORDER BY p.dueDate ASC
        """)
    List<Payment> findOverduePayments(LocalDate date);

    @Query(value = """
        SELECT SUM(p.amount) FROM payments p
        WHERE p.status = 'PAID'
          AND MONTH(p.payment_date) = :month
          AND YEAR(p.payment_date)  = :year
        """, nativeQuery = true)
    BigDecimal sumMonthlyRevenue(int month, int year);

    @Query("""
        SELECT p FROM Payment p
        WHERE p.dueDate BETWEEN :start AND :end AND p.status = 'PENDING'
        """)
    List<Payment> findUpcomingDuePayments(LocalDate start, LocalDate end);

    @Query("SELECT p FROM Payment p ORDER BY p.createdAt DESC")
    List<Payment> findRecentPayments(Pageable pageable);
}
