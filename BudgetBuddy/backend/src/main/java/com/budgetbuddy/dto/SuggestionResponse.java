package com.budgetbuddy.dto;

import java.math.BigDecimal;
import java.util.List;

public class SuggestionResponse {

    public static class CategorySuggestion {
        private String category;
        private BigDecimal currentLimit;
        private BigDecimal currentSpent;
        private BigDecimal suggestedLimit;
        private boolean overBudget;

        public CategorySuggestion(String category, BigDecimal currentLimit, BigDecimal currentSpent,
                                  BigDecimal suggestedLimit, boolean overBudget) {
            this.category = category;
            this.currentLimit = currentLimit;
            this.currentSpent = currentSpent;
            this.suggestedLimit = suggestedLimit;
            this.overBudget = overBudget;
        }

        public String getCategory() { return category; }
        public BigDecimal getCurrentLimit() { return currentLimit; }
        public BigDecimal getCurrentSpent() { return currentSpent; }
        public BigDecimal getSuggestedLimit() { return suggestedLimit; }
        public boolean isOverBudget() { return overBudget; }
    }

    private String currentMonth;
    private String nextMonth;
    private BigDecimal income;
    private BigDecimal totalSuggested;
    private List<CategorySuggestion> suggestions;

    public SuggestionResponse(String currentMonth, String nextMonth, BigDecimal income,
                              BigDecimal totalSuggested, List<CategorySuggestion> suggestions) {
        this.currentMonth = currentMonth;
        this.nextMonth = nextMonth;
        this.income = income;
        this.totalSuggested = totalSuggested;
        this.suggestions = suggestions;
    }

    public String getCurrentMonth() { return currentMonth; }
    public String getNextMonth() { return nextMonth; }
    public BigDecimal getIncome() { return income; }
    public BigDecimal getTotalSuggested() { return totalSuggested; }
    public List<CategorySuggestion> getSuggestions() { return suggestions; }
}
