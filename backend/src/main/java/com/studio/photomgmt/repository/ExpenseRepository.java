package com.studio.photomgmt.repository;

import com.studio.photomgmt.entity.Expense;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Repository
public interface ExpenseRepository extends JpaRepository<Expense, Long> {

    List<Expense> findByOrderId(Long orderId);
    Page<Expense> findByCategory(Expense.ExpenseCategory category, Pageable pageable);
    List<Expense> findByExpenseDateBetween(LocalDate start, LocalDate end);

    /* ── Tenant-scoped ─────────────────────────────────────── */

    Page<Expense> findByStudioId(Long studioId, Pageable pageable);

    Page<Expense> findByStudioIdAndCategory(Long studioId, Expense.ExpenseCategory category, Pageable pageable);

    @Query("""
        SELECT SUM(e.amount) FROM Expense e
        WHERE e.studioId = :studioId
          AND MONTH(e.expenseDate) = :month
          AND YEAR(e.expenseDate)  = :year
        """)
    BigDecimal sumMonthlyExpensesByStudio(Long studioId, int month, int year);

    @Query("""
        SELECT e.category, SUM(e.amount) FROM Expense e
        WHERE e.studioId = :studioId
          AND e.expenseDate BETWEEN :start AND :end
        GROUP BY e.category
        ORDER BY SUM(e.amount) DESC
        """)
    List<Object[]> expenseByCategoryAndStudio(Long studioId, LocalDate start, LocalDate end);

    /* ── Platform-wide (SYSTEM_ADMIN) ──────────────────────── */

    @Query("""
        SELECT SUM(e.amount) FROM Expense e
        WHERE MONTH(e.expenseDate) = :month AND YEAR(e.expenseDate) = :year
        """)
    BigDecimal sumMonthlyExpenses(int month, int year);

    @Query("""
        SELECT e.category, SUM(e.amount) FROM Expense e
        WHERE e.expenseDate BETWEEN :start AND :end
        GROUP BY e.category ORDER BY SUM(e.amount) DESC
        """)
    List<Object[]> expenseByCategory(LocalDate start, LocalDate end);
}
