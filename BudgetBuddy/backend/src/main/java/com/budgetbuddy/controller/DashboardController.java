package com.budgetbuddy.controller;

import com.budgetbuddy.dto.DashboardSummaryResponse;
import com.budgetbuddy.entity.User;
import com.budgetbuddy.service.AnalyticsService;
import com.budgetbuddy.service.UserService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    private final AnalyticsService analyticsService;
    private final UserService userService;

    public DashboardController(AnalyticsService analyticsService, UserService userService) {
        this.analyticsService = analyticsService;
        this.userService = userService;
    }

    @GetMapping("/summary")
    public ResponseEntity<DashboardSummaryResponse> getSummary(
            Authentication auth,
            @RequestParam(required = false) String month) {
        User user = userService.getAuthenticatedUser(auth);
        return ResponseEntity.ok(analyticsService.getDashboardSummary(user, month));
    }
}
