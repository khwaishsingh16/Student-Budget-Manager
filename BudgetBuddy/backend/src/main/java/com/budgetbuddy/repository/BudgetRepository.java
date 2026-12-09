package com.budgetbuddy.repository;

import com.budgetbuddy.entity.Budget;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface BudgetRepository extends JpaRepository<Budget, Long> {
    List<Budget> findByPlanPlanId(Long planId);
}
