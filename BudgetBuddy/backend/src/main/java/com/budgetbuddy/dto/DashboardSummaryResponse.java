package com.budgetbuddy.dto;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

public class DashboardSummaryResponse {

    public static class MonthlyExpensePoint {
        private String month;
        private BigDecimal total;

        public MonthlyExpensePoint(String month, BigDecimal total) {
            this.month = month;
            this.total = total;
        }

        public String getMonth() { return month; }
        public BigDecimal getTotal() { return total; }
    }

    private String month;
    private BigDecimal totalBalance;
    private BigDecimal monthlyIncome;
    private BigDecimal monthlyExpenses;
    private BigDecimal savings;
    private BigDecimal totalBudgetLimit;
    private double budgetUsedPercent;
    private List<MonthlyExpensePoint> monthlyTrend;
    private Map<String, BigDecimal> categoryBreakdown;
    private List<ExpenseResponse> recentTransactions;
    private List<ReminderResponse> upcomingPayments;

    public DashboardSummaryResponse(
            String month,
            BigDecimal totalBalance,
            BigDecimal monthlyIncome,
            BigDecimal monthlyExpenses,
            BigDecimal savings,
            BigDecimal totalBudgetLimit,
            double budgetUsedPercent,
            List<MonthlyExpensePoint> monthlyTrend,
            Map<String, BigDecimal> categoryBreakdown,
            List<ExpenseResponse> recentTransactions,
            List<ReminderResponse> upcomingPayments) {
        this.month = month;
        this.totalBalance = totalBalance;
        this.monthlyIncome = monthlyIncome;
        this.monthlyExpenses = monthlyExpenses;
        this.savings = savings;
        this.totalBudgetLimit = totalBudgetLimit;
        this.budgetUsedPercent = budgetUsedPercent;
        this.monthlyTrend = monthlyTrend;
        this.categoryBreakdown = categoryBreakdown;
        this.recentTransactions = recentTransactions;
        this.upcomingPayments = upcomingPayments;
    }

    public String getMonth() { return month; }
    public BigDecimal getTotalBalance() { return totalBalance; }
    public BigDecimal getMonthlyIncome() { return monthlyIncome; }
    public BigDecimal getMonthlyExpenses() { return monthlyExpenses; }
    public BigDecimal getSavings() { return savings; }
    public BigDecimal getTotalBudgetLimit() { return totalBudgetLimit; }
    public double getBudgetUsedPercent() { return budgetUsedPercent; }
    public List<MonthlyExpensePoint> getMonthlyTrend() { return monthlyTrend; }
    public Map<String, BigDecimal> getCategoryBreakdown() { return categoryBreakdown; }
    public List<ExpenseResponse> getRecentTransactions() { return recentTransactions; }
    public List<ReminderResponse> getUpcomingPayments() { return upcomingPayments; }
}
