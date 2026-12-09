package com.budgetbuddy.service;

import com.budgetbuddy.dto.ReminderRequest;
import com.budgetbuddy.dto.ReminderResponse;
import com.budgetbuddy.entity.Expense;
import com.budgetbuddy.entity.Reminder;
import com.budgetbuddy.entity.User;
import com.budgetbuddy.exception.ResourceNotFoundException;
import com.budgetbuddy.repository.ExpenseRepository;
import com.budgetbuddy.repository.ReminderRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;

/**
 * Manages upcoming payment reminders, urgency status, and mark-as-paid automation.
 */
@Service
public class ReminderService {

    private final ReminderRepository reminderRepository;
    private final ExpenseRepository expenseRepository;

    public ReminderService(ReminderRepository reminderRepository, ExpenseRepository expenseRepository) {
        this.reminderRepository = reminderRepository;
        this.expenseRepository = expenseRepository;
    }

    @Transactional
    public ReminderResponse createReminder(User user, ReminderRequest req) {
        Reminder r = new Reminder();
        r.setUser(user);
        r.setTitle(req.getTitle().trim());
        r.setAmount(req.getAmount());
        r.setDueDate(req.getDueDate());
        r.setCategory(req.getCategory().trim());
        r.setRepeatType(req.getRepeatType().trim().toLowerCase());
        r.setStatus(req.getStatus() != null && !req.getStatus().isBlank()
                ? req.getStatus().trim().toUpperCase() : "PENDING");
        return toResponse(reminderRepository.save(r));
    }

    public List<ReminderResponse> getReminders(User user) {
        return reminderRepository.findByUserUserIdOrderByDueDateAscReminderIdAsc(user.getUserId())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public ReminderResponse updateReminder(User user, Long id, ReminderRequest req) {
        Reminder r = reminderRepository.findByReminderIdAndUserUserId(id, user.getUserId())
                .orElseThrow(() -> new ResourceNotFoundException("Reminder not found."));
        r.setTitle(req.getTitle().trim());
        r.setAmount(req.getAmount());
        r.setDueDate(req.getDueDate());
        r.setCategory(req.getCategory().trim());
        r.setRepeatType(req.getRepeatType().trim().toLowerCase());
        if (req.getStatus() != null && !req.getStatus().isBlank()) {
            r.setStatus(req.getStatus().trim().toUpperCase());
        }
        return toResponse(reminderRepository.save(r));
    }

    @Transactional
    public void deleteReminder(User user, Long id) {
        Reminder r = reminderRepository.findByReminderIdAndUserUserId(id, user.getUserId())
                .orElseThrow(() -> new ResourceNotFoundException("Reminder not found."));
        reminderRepository.delete(r);
    }

    @Transactional
    public ReminderResponse markAsPaid(User user, Long id, boolean createExpense) {
        Reminder r = reminderRepository.findByReminderIdAndUserUserId(id, user.getUserId())
                .orElseThrow(() -> new ResourceNotFoundException("Reminder not found."));

        r.setStatus("PAID");
        Reminder saved = reminderRepository.save(r);

        if (createExpense) {
            Expense expense = new Expense();
            expense.setUser(user);
            expense.setAmount(r.getAmount());
            expense.setCategory(r.getCategory());
            expense.setExpenseDate(LocalDate.now());
            expense.setNote("Paid reminder: " + r.getTitle());
            expenseRepository.save(expense);
        }

        // Schedule next occurrence automatically for weekly or monthly repeating bills
        if ("weekly".equalsIgnoreCase(r.getRepeatType()) || "monthly".equalsIgnoreCase(r.getRepeatType())) {
            Reminder next = new Reminder();
            next.setUser(user);
            next.setTitle(r.getTitle());
            next.setAmount(r.getAmount());
            next.setCategory(r.getCategory());
            next.setRepeatType(r.getRepeatType());
            next.setStatus("PENDING");
            next.setDueDate("weekly".equalsIgnoreCase(r.getRepeatType())
                    ? r.getDueDate().plusWeeks(1)
                    : r.getDueDate().plusMonths(1));
            reminderRepository.save(next);
        }

        return toResponse(saved);
    }

    public ReminderResponse toResponse(Reminder r) {
        String urgency;
        if ("PAID".equalsIgnoreCase(r.getStatus())) {
            urgency = "paid";
        } else {
            long daysUntil = ChronoUnit.DAYS.between(LocalDate.now(), r.getDueDate());
            if (daysUntil < 0) {
                urgency = "overdue";
            } else if (daysUntil <= 3) {
                urgency = "soon";
            } else {
                urgency = "upcoming";
            }
        }
        return new ReminderResponse(
                r.getReminderId(),
                r.getTitle(),
                r.getAmount(),
                r.getDueDate(),
                r.getCategory(),
                r.getRepeatType(),
                r.getStatus(),
                urgency
        );
    }
}
