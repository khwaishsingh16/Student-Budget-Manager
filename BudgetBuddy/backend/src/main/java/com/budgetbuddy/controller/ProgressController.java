package com.budgetbuddy.controller;

import com.budgetbuddy.dto.ProgressResponse;
import com.budgetbuddy.entity.User;
import com.budgetbuddy.service.AnalyticsService;
import com.budgetbuddy.service.UserService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/progress")
public class ProgressController {

    private final AnalyticsService analyticsService;
    private final UserService userService;

    public ProgressController(AnalyticsService analyticsService, UserService userService) {
        this.analyticsService = analyticsService;
        this.userService = userService;
    }

    @GetMapping
    public ResponseEntity<ProgressResponse> getProgress(
            Authentication auth, @RequestParam(required = false) String month) {
        User user = userService.getAuthenticatedUser(auth);
        return ResponseEntity.ok(analyticsService.getProgress(user, month));
    }
}
