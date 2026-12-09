package com.budgetbuddy.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.util.Map;

public class PlanRequest {

    @NotBlank(message = "Month (YYYY-MM) is required")
    private String month;

    @NotNull(message = "Monthly income is required")
    @DecimalMin(value = "0.00", message = "Income cannot be negative")
    private BigDecimal income;

    @NotNull(message = "Category budgets are required")
    private Map<String, BigDecimal> categories;

    public String getMonth() { return month; }
    public void setMonth(String month) { this.month = month; }

    public BigDecimal getIncome() { return income; }
    public void setIncome(BigDecimal income) { this.income = income; }

    public Map<String, BigDecimal> getCategories() { return categories; }
    public void setCategories(Map<String, BigDecimal> categories) { this.categories = categories; }
}
