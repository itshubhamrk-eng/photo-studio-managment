package com.studio.photomgmt.repository;

import com.studio.photomgmt.entity.Payment;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface PaymentRepository extends JpaRepository<Payment, Long> {

    List<Payment> findByOrderId(Long orderId);
    Optional<Payment> findFirstByOrderIdAndNotes(Long orderId, String notes);
    List<Payment> findByStatusAndDueDateBefore(Payment.PaymentStatus status, LocalDate date);

    @Query("SELECT SUM(p.amount) FROM Payment p WHERE p.order.id = :orderId AND p.status = 'PAID'")
    BigDecimal sumPaidAmountByOrder(Long orderId);

    /** Rows of [orderId, paid total] for the given orders; orders without payments are absent. */
    @Query("SELECT p.order.id, SUM(p.amount) FROM Payment p WHERE p.order.id IN :orderIds AND p.status = 'PAID' GROUP BY p.order.id")
    List<Object[]> sumPaidByOrders(Collection<Long> orderIds);

    /* ── Tenant-scoped ─────────────────────────────────────── */

    @Query("""
        SELECT p FROM Payment p
        WHERE p.order.studio.id = :studioId
          AND p.status IN ('PENDING', 'OVERDUE') AND p.dueDate <= :date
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

    @Query("""
        SELECT SUM(p.amount) FROM Payment p
        WHERE p.status = 'PAID'
          AND p.order.studio.id = :studioId
          AND MONTH(p.paymentDate) = :month
          AND YEAR(p.paymentDate)  = :year
        """)
    BigDecimal sumMonthlyRevenueByStudio(Long studioId, int month, int year);

    /* ── Platform-wide (SYSTEM_ADMIN) ──────────────────────── */

    @Query("""
        SELECT p FROM Payment p
        WHERE p.status IN ('PENDING', 'OVERDUE') AND p.dueDate <= :date
        ORDER BY p.dueDate ASC
        """)
    List<Payment> findOverduePayments(LocalDate date);

    @Query("""
        SELECT SUM(p.amount) FROM Payment p
        WHERE p.status = 'PAID'
          AND MONTH(p.paymentDate) = :month
          AND YEAR(p.paymentDate)  = :year
        """)
    BigDecimal sumMonthlyRevenue(int month, int year);

    @Query("""
        SELECT p FROM Payment p
        WHERE p.dueDate BETWEEN :start AND :end AND p.status = 'PENDING'
        """)
    List<Payment> findUpcomingDuePayments(LocalDate start, LocalDate end);

    @Query("SELECT p FROM Payment p ORDER BY p.createdAt DESC")
    List<Payment> findRecentPayments(Pageable pageable);
}
