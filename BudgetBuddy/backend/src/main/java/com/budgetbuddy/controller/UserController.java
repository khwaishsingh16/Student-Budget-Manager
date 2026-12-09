package com.budgetbuddy.controller;

import com.budgetbuddy.dto.PasswordChangeRequest;
import com.budgetbuddy.dto.PreferencesDto;
import com.budgetbuddy.dto.UserProfileDto;
import com.budgetbuddy.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping("/profile")
    public ResponseEntity<UserProfileDto> getProfile(Authentication auth) {
        return ResponseEntity.ok(userService.getProfile(auth));
    }

    @PutMapping("/profile")
    public ResponseEntity<UserProfileDto> updateProfile(
            Authentication auth, @Valid @RequestBody UserProfileDto request) {
        return ResponseEntity.ok(userService.updateProfile(auth, request));
    }

    @PutMapping("/password")
    public ResponseEntity<Map<String, String>> changePassword(
            Authentication auth, @Valid @RequestBody PasswordChangeRequest request) {
        userService.changePassword(auth, request);
        return ResponseEntity.ok(Map.of("message", "Password updated successfully."));
    }

    @GetMapping("/preferences")
    public ResponseEntity<PreferencesDto> getPreferences(Authentication auth) {
        return ResponseEntity.ok(userService.getPreferences(auth));
    }

    @PutMapping("/preferences")
    public ResponseEntity<PreferencesDto> updatePreferences(
            Authentication auth, @Valid @RequestBody PreferencesDto request) {
        return ResponseEntity.ok(userService.updatePreferences(auth, request));
    }
}
