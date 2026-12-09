package com.budgetbuddy.controller;

import com.budgetbuddy.dto.PlanRequest;
import com.budgetbuddy.dto.PlanResponse;
import com.budgetbuddy.dto.SuggestionResponse;
import com.budgetbuddy.entity.User;
import com.budgetbuddy.service.AnalyticsService;
import com.budgetbuddy.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/suggestion")
public class SuggestionController {

    private final AnalyticsService analyticsService;
    private final UserService userService;

    public SuggestionController(AnalyticsService analyticsService, UserService userService) {
        this.analyticsService = analyticsService;
        this.userService = userService;
    }

    @GetMapping
    public ResponseEntity<SuggestionResponse> getSuggestion(
            Authentication auth, @RequestParam(required = false) String month) {
        User user = userService.getAuthenticatedUser(auth);
        return ResponseEntity.ok(analyticsService.getNextMonthSuggestion(user, month));
    }

    @PostMapping("/accept")
    public ResponseEntity<PlanResponse> acceptSuggestion(
            Authentication auth, @Valid @RequestBody PlanRequest request) {
        User user = userService.getAuthenticatedUser(auth);
        return ResponseEntity.ok(analyticsService.acceptSuggestion(user, request));
    }
}
