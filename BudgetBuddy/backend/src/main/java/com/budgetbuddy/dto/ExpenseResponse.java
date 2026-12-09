package com.budgetbuddy.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public class ExpenseResponse {
    private Long expenseId;
    private BigDecimal amount;
    private String category;
    private LocalDate expenseDate;
    private String note;

    public ExpenseResponse(Long expenseId, BigDecimal amount, String category, LocalDate expenseDate, String note) {
        this.expenseId = expenseId;
        this.amount = amount;
        this.category = category;
        this.expenseDate = expenseDate;
        this.note = note;
    }

    public Long getExpenseId() { return expenseId; }
    public BigDecimal getAmount() { return amount; }
    public String getCategory() { return category; }
    public LocalDate getExpenseDate() { return expenseDate; }
    public String getNote() { return note; }
}
