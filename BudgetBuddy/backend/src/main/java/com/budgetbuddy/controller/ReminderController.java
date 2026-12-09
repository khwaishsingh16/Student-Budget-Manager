package com.budgetbuddy.controller;

import com.budgetbuddy.dto.ReminderRequest;
import com.budgetbuddy.dto.ReminderResponse;
import com.budgetbuddy.entity.User;
import com.budgetbuddy.service.ReminderService;
import com.budgetbuddy.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/reminders")
public class ReminderController {

    private final ReminderService reminderService;
    private final UserService userService;

    public ReminderController(ReminderService reminderService, UserService userService) {
        this.reminderService = reminderService;
        this.userService = userService;
    }

    @PostMapping
    public ResponseEntity<ReminderResponse> createReminder(
            Authentication auth, @Valid @RequestBody ReminderRequest request) {
        User user = userService.getAuthenticatedUser(auth);
        return ResponseEntity.status(HttpStatus.CREATED).body(reminderService.createReminder(user, request));
    }

    @GetMapping
    public ResponseEntity<List<ReminderResponse>> getReminders(Authentication auth) {
        User user = userService.getAuthenticatedUser(auth);
        return ResponseEntity.ok(reminderService.getReminders(user));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ReminderResponse> updateReminder(
            Authentication auth,
            @PathVariable Long id,
            @Valid @RequestBody ReminderRequest request) {
        User user = userService.getAuthenticatedUser(auth);
        return ResponseEntity.ok(reminderService.updateReminder(user, id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, String>> deleteReminder(
            Authentication auth, @PathVariable Long id) {
        User user = userService.getAuthenticatedUser(auth);
        reminderService.deleteReminder(user, id);
        return ResponseEntity.ok(Map.of("message", "Reminder deleted successfully."));
    }

    @PutMapping("/{id}/paid")
    public ResponseEntity<ReminderResponse> markPaid(
            Authentication auth,
            @PathVariable Long id,
            @RequestBody(required = false) Map<String, Boolean> body) {
        User user = userService.getAuthenticatedUser(auth);
        boolean createExpense = body != null && Boolean.TRUE.equals(body.get("createExpense"));
        return ResponseEntity.ok(reminderService.markAsPaid(user, id, createExpense));
    }
}
