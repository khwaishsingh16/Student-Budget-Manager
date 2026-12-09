package com.budgetbuddy.service;

import com.budgetbuddy.dto.PlanRequest;
import com.budgetbuddy.dto.PlanResponse;
import com.budgetbuddy.entity.Budget;
import com.budgetbuddy.entity.Plan;
import com.budgetbuddy.entity.User;
import com.budgetbuddy.repository.PlanRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.YearMonth;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Manages monthly income plans and per-category budget limits.
 */
@Service
public class PlanService {

    public static final List<String> DEFAULT_CATEGORIES = List.of(
            "Food", "Travel", "Rent", "Study", "Entertainment", "Other"
    );

    private final PlanRepository planRepository;

    public PlanService(PlanRepository planRepository) {
        this.planRepository = planRepository;
    }

    @Transactional
    public PlanResponse savePlan(User user, PlanRequest req) {
        String month = normalizeMonth(req.getMonth());

        Plan plan = planRepository.findByUserUserIdAndMonth(user.getUserId(), month)
                .orElseGet(() -> {
                    Plan p = new Plan();
                    p.setUser(user);
                    p.setMonth(month);
                    return p;
                });

        plan.setIncome(req.getIncome());
        plan.getBudgets().clear();

        for (String category : DEFAULT_CATEGORIES) {
            BigDecimal limit = req.getCategories().getOrDefault(category, BigDecimal.ZERO);
            if (limit.compareTo(BigDecimal.ZERO) < 0) {
                limit = BigDecimal.ZERO;
            }
            Budget budget = new Budget();
            budget.setPlan(plan);
            budget.setCategory(category);
            budget.setLimitAmount(limit);
            plan.getBudgets().add(budget);
        }

        Plan saved = planRepository.save(plan);
        return toPlanResponse(saved);
    }

    public PlanResponse getPlan(User user, String monthParam) {
        String month = normalizeMonth(monthParam);
        return planRepository.findByUserUserIdAndMonth(user.getUserId(), month)
                .map(this::toPlanResponse)
                .orElseGet(() -> {
                    Map<String, BigDecimal> emptyCats = new LinkedHashMap<>();
                    for (String c : DEFAULT_CATEGORIES) {
                        emptyCats.put(c, BigDecimal.ZERO);
                    }
                    return new PlanResponse(null, month, BigDecimal.ZERO, emptyCats, BigDecimal.ZERO);
                });
    }

    private PlanResponse toPlanResponse(Plan plan) {
        Map<String, BigDecimal> map = new LinkedHashMap<>();
        for (String c : DEFAULT_CATEGORIES) {
            map.put(c, BigDecimal.ZERO);
        }
        BigDecimal totalBudgeted = BigDecimal.ZERO;
        for (Budget b : plan.getBudgets()) {
            map.put(b.getCategory(), b.getLimitAmount());
            totalBudgeted = totalBudgeted.add(b.getLimitAmount());
        }
        return new PlanResponse(plan.getPlanId(), plan.getMonth(), plan.getIncome(), map, totalBudgeted);
    }

    public String normalizeMonth(String monthParam) {
        if (monthParam == null || monthParam.isBlank()) {
            return YearMonth.now().toString();
        }
        return YearMonth.parse(monthParam.trim()).toString();
    }
}
