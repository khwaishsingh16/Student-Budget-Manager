package com.budgetbuddy.repository;

import com.budgetbuddy.entity.Plan;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface PlanRepository extends JpaRepository<Plan, Long> {
    Optional<Plan> findByUserUserIdAndMonth(Long userId, String month);
    List<Plan> findByUserUserIdOrderByMonthDesc(Long userId);
}
