package com.budgetbuddy.repository;

import com.budgetbuddy.entity.Expense;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface ExpenseRepository extends JpaRepository<Expense, Long> {

    List<Expense> findByUserUserIdOrderByExpenseDateDescExpenseIdDesc(Long userId);

    Optional<Expense> findByExpenseIdAndUserUserId(Long expenseId, Long userId);

    @Query("""
        SELECT e FROM Expense e
        WHERE e.user.userId = :userId
          AND (:startDate IS NULL OR e.expenseDate >= :startDate)
          AND (:endDate IS NULL OR e.expenseDate <= :endDate)
          AND (:category IS NULL OR :category = '' OR LOWER(e.category) = LOWER(:category))
          AND (:search IS NULL OR :search = '' OR LOWER(e.note) LIKE LOWER(CONCAT('%', :search, '%'))
               OR LOWER(e.category) LIKE LOWER(CONCAT('%', :search, '%')))
        ORDER BY e.expenseDate DESC, e.expenseId DESC
        """)
    List<Expense> findFilteredExpenses(
            @Param("userId") Long userId,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate,
            @Param("category") String category,
            @Param("search") String search
    );
}
