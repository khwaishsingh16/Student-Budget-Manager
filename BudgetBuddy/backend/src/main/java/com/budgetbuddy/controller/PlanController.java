package com.budgetbuddy.controller;

import com.budgetbuddy.dto.PlanRequest;
import com.budgetbuddy.dto.PlanResponse;
import com.budgetbuddy.entity.User;
import com.budgetbuddy.service.PlanService;
import com.budgetbuddy.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/plan")
public class PlanController {

    private final PlanService planService;
    private final UserService userService;

    public PlanController(PlanService planService, UserService userService) {
        this.planService = planService;
        this.userService = userService;
    }

    @PostMapping
    public ResponseEntity<PlanResponse> savePlan(
            Authentication auth, @Valid @RequestBody PlanRequest request) {
        User user = userService.getAuthenticatedUser(auth);
        return ResponseEntity.ok(planService.savePlan(user, request));
    }

    @GetMapping
    public ResponseEntity<PlanResponse> getPlan(
            Authentication auth, @RequestParam(required = false) String month) {
        User user = userService.getAuthenticatedUser(auth);
        return ResponseEntity.ok(planService.getPlan(user, month));
    }
}
