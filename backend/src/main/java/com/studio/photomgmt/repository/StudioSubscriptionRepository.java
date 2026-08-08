package com.studio.photomgmt.repository;

import com.studio.photomgmt.entity.StudioSubscription;
import com.studio.photomgmt.entity.StudioSubscription.SubscriptionStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface StudioSubscriptionRepository extends JpaRepository<StudioSubscription, Long> {

    /** Latest active/trial subscription for a studio. */
    @Query("""
        SELECT s FROM StudioSubscription s
        WHERE s.studio.id = :studioId
          AND s.status IN (com.studio.photomgmt.entity.StudioSubscription.SubscriptionStatus.ACTIVE,
                          com.studio.photomgmt.entity.StudioSubscription.SubscriptionStatus.TRIAL)
        ORDER BY s.startDate DESC
        """)
    Optional<StudioSubscription> findActiveByStudioId(@Param("studioId") Long studioId);

    /** Full billing history for a studio, newest first. */
    List<StudioSubscription> findByStudio_IdOrderByCreatedAtDesc(Long studioId);

    /** Subscriptions expiring between two dates (for expiry notifications). */
    @Query("""
        SELECT s FROM StudioSubscription s
        WHERE s.status IN (com.studio.photomgmt.entity.StudioSubscription.SubscriptionStatus.ACTIVE,
                          com.studio.photomgmt.entity.StudioSubscription.SubscriptionStatus.TRIAL)
          AND s.endDate BETWEEN :from AND :to
        """)
    List<StudioSubscription> findExpiringSoon(@Param("from") LocalDate from, @Param("to") LocalDate to);

    @Query("""
        SELECT COUNT(s) FROM StudioSubscription s
        WHERE s.status IN (com.studio.photomgmt.entity.StudioSubscription.SubscriptionStatus.ACTIVE,
                          com.studio.photomgmt.entity.StudioSubscription.SubscriptionStatus.TRIAL)
          AND s.endDate BETWEEN :from AND :to
        """)
    long countExpiringSoon(@Param("from") LocalDate from, @Param("to") LocalDate to);

    /** Subscriptions past their end date but still marked active/trial (for batch expiry job). */
    @Query("""
        SELECT s FROM StudioSubscription s
        WHERE s.status IN (com.studio.photomgmt.entity.StudioSubscription.SubscriptionStatus.ACTIVE,
                          com.studio.photomgmt.entity.StudioSubscription.SubscriptionStatus.TRIAL)
          AND s.endDate < :today
        """)
    List<StudioSubscription> findExpired(@Param("today") LocalDate today);

    long countByStatus(SubscriptionStatus status);

    /** All active studio subscriptions for System Admin view. */
    List<StudioSubscription> findByStatusOrderByEndDateAsc(SubscriptionStatus status);

    @Query("""
        SELECT COALESCE(SUM(s.amount), 0) FROM StudioSubscription s
        WHERE s.paymentStatus = com.studio.photomgmt.entity.StudioSubscription.PaymentStatus.PAID
          AND YEAR(s.createdAt) = :year AND MONTH(s.createdAt) = :month
        """)
    java.math.BigDecimal sumRevenueByYearMonth(@Param("year") int year, @Param("month") int month);
}
