package com.budgetbuddy.repository;

import com.budgetbuddy.entity.SplitExpense;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface SplitExpenseRepository extends JpaRepository<SplitExpense, Long> {
    List<SplitExpense> findByUserUserIdOrderBySplitDateDescSplitIdDesc(Long userId);
    Optional<SplitExpense> findBySplitIdAndUserUserId(Long splitId, Long userId);
}
