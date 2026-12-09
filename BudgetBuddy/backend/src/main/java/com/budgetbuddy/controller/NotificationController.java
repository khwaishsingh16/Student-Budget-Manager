package com.budgetbuddy.controller;

import com.budgetbuddy.dto.NotificationItemDto;
import com.budgetbuddy.dto.PreferencesDto;
import com.budgetbuddy.dto.ProgressResponse;
import com.budgetbuddy.dto.ReminderResponse;
import com.budgetbuddy.entity.User;
import com.budgetbuddy.service.AnalyticsService;
import com.budgetbuddy.service.ReminderService;
import com.budgetbuddy.service.UserService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.List;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final AnalyticsService analyticsService;
    private final ReminderService reminderService;
    private final UserService userService;

    public NotificationController(
            AnalyticsService analyticsService,
            ReminderService reminderService,
            UserService userService) {
        this.analyticsService = analyticsService;
        this.reminderService = reminderService;
        this.userService = userService;
    }

    @GetMapping
    public ResponseEntity<List<NotificationItemDto>> getNotifications(
            Authentication auth, @RequestParam(required = false) String month) {
        User user = userService.getAuthenticatedUser(auth);
        PreferencesDto prefs = userService.getPreferences(auth);
        List<NotificationItemDto> items = new ArrayList<>();

        ProgressResponse progress = analyticsService.getProgress(user, month);
        ProgressResponse.CategoryProgress topCategory = null;
        for (ProgressResponse.CategoryProgress cp : progress.getCategories()) {
            if (topCategory == null || cp.getSpent().compareTo(topCategory.getSpent()) > 0) {
                topCategory = cp;
            }
        }
        String topLabel = (topCategory != null && topCategory.getSpent().doubleValue() > 0)
                ? String.format(" · Top: %s (%.0f%%)", topCategory.getCategory(), topCategory.getPercentage())
                : "";
        items.add(new NotificationItemDto(
                "monthly-summary-" + progress.getMonth(),
                "summary",
                "info",
                "Monthly Expense Summary (" + progress.getMonth() + ")",
                String.format("Spent %s%s of %s%s budget (%.0f%%)%s · Remaining %s%s",
                        prefs.getCurrency(), progress.getTotalSpent(),
                        prefs.getCurrency(), progress.getTotalBudget(),
                        progress.getOverallPercentage(),
                        topLabel,
                        prefs.getCurrency(), progress.getRemainingBalance()),
                "dashboard.html"
        ));

        if (Boolean.TRUE.equals(prefs.getBudgetAlerts())) {
            for (ProgressResponse.CategoryProgress cp : progress.getCategories()) {
                if ("over".equals(cp.getStatus())) {
                    items.add(new NotificationItemDto(
                            "budget-over-" + cp.getCategory(),
                            "budget",
                            "danger",
                            cp.getCategory() + " Over Budget",
                            String.format("Spent %s%s of %s%s (%.0f%%)",
                                    prefs.getCurrency(), cp.getSpent(),
                                    prefs.getCurrency(), cp.getBudgetLimit(), cp.getPercentage()),
                            "progress.html"
                    ));
                } else if ("warning".equals(cp.getStatus())) {
                    items.add(new NotificationItemDto(
                            "budget-warn-" + cp.getCategory(),
                            "budget",
                            "warning",
                            cp.getCategory() + " Near Budget Limit",
                            String.format("Used %.0f%% (%s%s / %s%s)",
                                    cp.getPercentage(), prefs.getCurrency(), cp.getSpent(),
                                    prefs.getCurrency(), cp.getBudgetLimit()),
                            "progress.html"
                    ));
                }
            }
        }

        if (Boolean.TRUE.equals(prefs.getPaymentReminders())) {
            List<ReminderResponse> reminders = reminderService.getReminders(user);
            for (ReminderResponse r : reminders) {
                if ("overdue".equals(r.getUrgency())) {
                    items.add(new NotificationItemDto(
                            "rem-over-" + r.getReminderId(),
                            "reminder",
                            "danger",
                            "Overdue: " + r.getTitle(),
                            String.format("%s%s was due on %s", prefs.getCurrency(), r.getAmount(), r.getDueDate()),
                            "reminders.html"
                    ));
                } else if ("soon".equals(r.getUrgency())) {
                    items.add(new NotificationItemDto(
                            "rem-soon-" + r.getReminderId(),
                            "reminder",
                            "warning",
                            "Due Soon: " + r.getTitle(),
                            String.format("%s%s due on %s", prefs.getCurrency(), r.getAmount(), r.getDueDate()),
                            "reminders.html"
                    ));
                }
            }
        }

        return ResponseEntity.ok(items);
    }
}
