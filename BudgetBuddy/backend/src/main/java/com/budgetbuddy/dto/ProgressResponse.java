package com.budgetbuddy.dto;

import java.math.BigDecimal;
import java.util.List;

public class ProgressResponse {

    public static class CategoryProgress {
        private String category;
        private BigDecimal budgetLimit;
        private BigDecimal spent;
        private BigDecimal remaining;
        private double percentage;
        private String status; // "normal", "warning", "over"

        public CategoryProgress(String category, BigDecimal budgetLimit, BigDecimal spent,
                                BigDecimal remaining, double percentage, String status) {
            this.category = category;
            this.budgetLimit = budgetLimit;
            this.spent = spent;
            this.remaining = remaining;
            this.percentage = percentage;
            this.status = status;
        }

        public String getCategory() { return category; }
        public BigDecimal getBudgetLimit() { return budgetLimit; }
        public BigDecimal getSpent() { return spent; }
        public BigDecimal getRemaining() { return remaining; }
        public double getPercentage() { return percentage; }
        public String getStatus() { return status; }
    }

    private String month;
    private BigDecimal income;
    private BigDecimal totalBudget;
    private BigDecimal totalSpent;
    private BigDecimal remainingBalance;
    private int alertThreshold;
    private List<CategoryProgress> categories;

    public ProgressResponse(String month, BigDecimal income, BigDecimal totalBudget,
                            BigDecimal totalSpent, BigDecimal remainingBalance,
                            int alertThreshold, List<CategoryProgress> categories) {
        this.month = month;
        this.income = income;
        this.totalBudget = totalBudget;
        this.totalSpent = totalSpent;
        this.remainingBalance = remainingBalance;
        this.alertThreshold = alertThreshold;
        this.categories = categories;
    }

    public String getMonth() { return month; }
    public BigDecimal getIncome() { return income; }
    public BigDecimal getTotalBudget() { return totalBudget; }
    public BigDecimal getTotalSpent() { return totalSpent; }
    public BigDecimal getRemainingBalance() { return remainingBalance; }
    public int getAlertThreshold() { return alertThreshold; }
    public List<CategoryProgress> getCategories() { return categories; }
}
