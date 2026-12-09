package com.budgetbuddy.dto;

import java.math.BigDecimal;
import java.util.Map;

public class PlanResponse {
    private Long planId;
    private String month;
    private BigDecimal income;
    private Map<String, BigDecimal> categories;
    private BigDecimal totalBudgeted;

    public PlanResponse(Long planId, String month, BigDecimal income,
                        Map<String, BigDecimal> categories, BigDecimal totalBudgeted) {
        this.planId = planId;
        this.month = month;
        this.income = income;
        this.categories = categories;
        this.totalBudgeted = totalBudgeted;
    }

    public Long getPlanId() { return planId; }
    public String getMonth() { return month; }
    public BigDecimal getIncome() { return income; }
    public Map<String, BigDecimal> getCategories() { return categories; }
    public BigDecimal getTotalBudgeted() { return totalBudgeted; }
}
