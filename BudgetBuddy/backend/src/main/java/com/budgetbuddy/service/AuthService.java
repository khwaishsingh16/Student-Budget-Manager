package com.budgetbuddy.service;

import com.budgetbuddy.dto.*;
import com.budgetbuddy.entity.User;
import com.budgetbuddy.entity.UserPreferences;
import com.budgetbuddy.exception.BadRequestException;
import com.budgetbuddy.repository.UserPreferencesRepository;
import com.budgetbuddy.repository.UserRepository;
import com.budgetbuddy.security.JwtUtil;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Handles student registration and login using BCrypt and JWT.
 */
@Service
public class AuthService {

    private final UserRepository userRepository;
    private final UserPreferencesRepository preferencesRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;
    private final UserService userService;

    public AuthService(
            UserRepository userRepository,
            UserPreferencesRepository preferencesRepository,
            PasswordEncoder passwordEncoder,
            JwtUtil jwtUtil,
            UserService userService) {
        this.userRepository = userRepository;
        this.preferencesRepository = preferencesRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtil = jwtUtil;
        this.userService = userService;
    }

    @Transactional
    public AuthResponse register(RegisterRequest req) {
        String email = req.getEmail().trim().toLowerCase();
        if (userRepository.existsByEmail(email)) {
            throw new BadRequestException("An account with this email already exists.");
        }

        User user = new User();
        user.setName(req.getName().trim());
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(req.getPassword()));
        user.setCollege(req.getCollege().trim());
        user.setCourse(req.getCourse().trim());
        user.setYear(req.getYear().trim());

        User savedUser = userRepository.save(user);

        UserPreferences prefs = new UserPreferences();
        prefs.setUser(savedUser);
        prefs.setCurrency("₹");
        prefs.setMonthStartDay(1);
        prefs.setBudgetAlerts(true);
        prefs.setAlertThreshold(80);
        prefs.setPaymentReminders(true);
        prefs.setTheme("system");
        preferencesRepository.save(prefs);

        String token = jwtUtil.generateToken(savedUser.getUserId(), savedUser.getEmail());
        return new AuthResponse(token, userService.toProfileDto(savedUser), userService.toPreferencesDto(prefs));
    }

    public AuthResponse login(LoginRequest req) {
        String email = req.getEmail().trim().toLowerCase();
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new BadRequestException("Invalid email or password."));

        if (!passwordEncoder.matches(req.getPassword(), user.getPasswordHash())) {
            throw new BadRequestException("Invalid email or password.");
        }

        UserPreferences prefs = preferencesRepository.findByUserUserId(user.getUserId())
                .orElseGet(() -> {
                    UserPreferences created = new UserPreferences();
                    created.setUser(user);
                    return preferencesRepository.save(created);
                });

        String token = jwtUtil.generateToken(user.getUserId(), user.getEmail());
        return new AuthResponse(token, userService.toProfileDto(user), userService.toPreferencesDto(prefs));
    }
}
