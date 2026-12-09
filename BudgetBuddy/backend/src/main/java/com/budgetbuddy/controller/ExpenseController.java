package com.budgetbuddy.controller;

import com.budgetbuddy.dto.ExpenseRequest;
import com.budgetbuddy.dto.ExpenseResponse;
import com.budgetbuddy.entity.User;
import com.budgetbuddy.service.ExpenseService;
import com.budgetbuddy.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/expenses")
public class ExpenseController {

    private final ExpenseService expenseService;
    private final UserService userService;

    public ExpenseController(ExpenseService expenseService, UserService userService) {
        this.expenseService = expenseService;
        this.userService = userService;
    }

    @PostMapping
    public ResponseEntity<ExpenseResponse> addExpense(
            Authentication auth, @Valid @RequestBody ExpenseRequest request) {
        User user = userService.getAuthenticatedUser(auth);
        return ResponseEntity.status(HttpStatus.CREATED).body(expenseService.addExpense(user, request));
    }

    @GetMapping
    public ResponseEntity<List<ExpenseResponse>> getExpenses(
            Authentication auth,
            @RequestParam(required = false) String month,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String search) {
        User user = userService.getAuthenticatedUser(auth);
        return ResponseEntity.ok(expenseService.getExpenses(user, month, category, search));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ExpenseResponse> updateExpense(
            Authentication auth,
            @PathVariable Long id,
            @Valid @RequestBody ExpenseRequest request) {
        User user = userService.getAuthenticatedUser(auth);
        return ResponseEntity.ok(expenseService.updateExpense(user, id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, String>> deleteExpense(
            Authentication auth, @PathVariable Long id) {
        User user = userService.getAuthenticatedUser(auth);
        expenseService.deleteExpense(user, id);
        return ResponseEntity.ok(Map.of("message", "Expense deleted successfully."));
    }
}
