package com.budgetbuddy.controller;

import com.budgetbuddy.dto.SplitRequest;
import com.budgetbuddy.dto.SplitResponse;
import com.budgetbuddy.entity.User;
import com.budgetbuddy.service.SplitService;
import com.budgetbuddy.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/splits")
public class SplitController {

    private final SplitService splitService;
    private final UserService userService;

    public SplitController(SplitService splitService, UserService userService) {
        this.splitService = splitService;
        this.userService = userService;
    }

    @GetMapping
    public ResponseEntity<List<SplitResponse>> getSplits(Authentication auth) {
        User user = userService.getAuthenticatedUser(auth);
        return ResponseEntity.ok(splitService.getSplits(user));
    }

    @PostMapping
    public ResponseEntity<SplitResponse> createSplit(
            Authentication auth, @Valid @RequestBody SplitRequest request) {
        User user = userService.getAuthenticatedUser(auth);
        return ResponseEntity.status(HttpStatus.CREATED).body(splitService.createSplit(user, request));
    }

    @PutMapping("/{splitId}/settle/{participantId}")
    public ResponseEntity<SplitResponse> toggleSettled(
            Authentication auth,
            @PathVariable Long splitId,
            @PathVariable Long participantId) {
        User user = userService.getAuthenticatedUser(auth);
        return ResponseEntity.ok(splitService.toggleSettled(user, splitId, participantId));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, String>> deleteSplit(
            Authentication auth, @PathVariable Long id) {
        User user = userService.getAuthenticatedUser(auth);
        splitService.deleteSplit(user, id);
        return ResponseEntity.ok(Map.of("message", "Shared expense deleted successfully."));
    }
}
