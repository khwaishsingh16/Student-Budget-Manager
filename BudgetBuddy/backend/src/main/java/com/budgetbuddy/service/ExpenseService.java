package com.budgetbuddy.service;

import com.budgetbuddy.dto.ExpenseRequest;
import com.budgetbuddy.dto.ExpenseResponse;
import com.budgetbuddy.entity.Expense;
import com.budgetbuddy.entity.User;
import com.budgetbuddy.exception.ResourceNotFoundException;
import com.budgetbuddy.repository.ExpenseRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;

/**
 * Handles CRUD operations and filtering for student expenses.
 */
@Service
public class ExpenseService {

    private final ExpenseRepository expenseRepository;

    public ExpenseService(ExpenseRepository expenseRepository) {
        this.expenseRepository = expenseRepository;
    }

    @Transactional
    public ExpenseResponse addExpense(User user, ExpenseRequest req) {
        Expense expense = new Expense();
        expense.setUser(user);
        expense.setAmount(req.getAmount());
        expense.setCategory(req.getCategory().trim());
        expense.setExpenseDate(req.getExpenseDate());
        expense.setNote(req.getNote() != null ? req.getNote().trim() : "");
        return toResponse(expenseRepository.save(expense));
    }

    public List<ExpenseResponse> getExpenses(User user, String month, String category, String search) {
        LocalDate startDate = null;
        LocalDate endDate = null;
        if (month != null && !month.isBlank()) {
            YearMonth ym = YearMonth.parse(month.trim());
            startDate = ym.atDay(1);
            endDate = ym.atEndOfMonth();
        }
        return expenseRepository.findFilteredExpenses(
                        user.getUserId(),
                        startDate,
                        endDate,
                        category != null ? category.trim() : null,
                        search != null ? search.trim() : null)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public ExpenseResponse updateExpense(User user, Long expenseId, ExpenseRequest req) {
        Expense expense = expenseRepository.findByExpenseIdAndUserUserId(expenseId, user.getUserId())
                .orElseThrow(() -> new ResourceNotFoundException("Expense not found."));
        expense.setAmount(req.getAmount());
        expense.setCategory(req.getCategory().trim());
        expense.setExpenseDate(req.getExpenseDate());
        expense.setNote(req.getNote() != null ? req.getNote().trim() : "");
        return toResponse(expenseRepository.save(expense));
    }

    @Transactional
    public void deleteExpense(User user, Long expenseId) {
        Expense expense = expenseRepository.findByExpenseIdAndUserUserId(expenseId, user.getUserId())
                .orElseThrow(() -> new ResourceNotFoundException("Expense not found."));
        expenseRepository.delete(expense);
    }

    public ExpenseResponse toResponse(Expense e) {
        return new ExpenseResponse(
                e.getExpenseId(),
                e.getAmount(),
                e.getCategory(),
                e.getExpenseDate(),
                e.getNote()
        );
    }
}
