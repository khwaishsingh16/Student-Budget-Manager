package com.budgetbuddy.service;

import com.budgetbuddy.dto.PasswordChangeRequest;
import com.budgetbuddy.dto.PreferencesDto;
import com.budgetbuddy.dto.UserProfileDto;
import com.budgetbuddy.entity.User;
import com.budgetbuddy.entity.UserPreferences;
import com.budgetbuddy.exception.BadRequestException;
import com.budgetbuddy.exception.ResourceNotFoundException;
import com.budgetbuddy.repository.UserPreferencesRepository;
import com.budgetbuddy.repository.UserRepository;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Manages authenticated student profile, password updates, and user preferences.
 */
@Service
public class UserService {

    private final UserRepository userRepository;
    private final UserPreferencesRepository preferencesRepository;
    private final PasswordEncoder passwordEncoder;

    public UserService(
            UserRepository userRepository,
            UserPreferencesRepository preferencesRepository,
            PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.preferencesRepository = preferencesRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public User getAuthenticatedUser(Authentication auth) {
        String email = auth.getName();
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User account not found."));
    }

    public UserProfileDto getProfile(Authentication auth) {
        return toProfileDto(getAuthenticatedUser(auth));
    }

    @Transactional
    public UserProfileDto updateProfile(Authentication auth, UserProfileDto dto) {
        User user = getAuthenticatedUser(auth);
        String newEmail = dto.getEmail().trim().toLowerCase();

        if (!user.getEmail().equalsIgnoreCase(newEmail) && userRepository.existsByEmail(newEmail)) {
            throw new BadRequestException("That email address is already in use.");
        }

        user.setName(dto.getName().trim());
        user.setEmail(newEmail);
        user.setCollege(dto.getCollege().trim());
        user.setCourse(dto.getCourse().trim());
        user.setYear(dto.getYear().trim());

        return toProfileDto(userRepository.save(user));
    }

    @Transactional
    public void changePassword(Authentication auth, PasswordChangeRequest req) {
        User user = getAuthenticatedUser(auth);
        if (!passwordEncoder.matches(req.getCurrentPassword(), user.getPasswordHash())) {
            throw new BadRequestException("Current password is incorrect.");
        }
        user.setPasswordHash(passwordEncoder.encode(req.getNewPassword()));
        userRepository.save(user);
    }

    public PreferencesDto getPreferences(Authentication auth) {
        User user = getAuthenticatedUser(auth);
        UserPreferences prefs = preferencesRepository.findByUserUserId(user.getUserId())
                .orElseGet(() -> {
                    UserPreferences defaults = new UserPreferences();
                    defaults.setUser(user);
                    return preferencesRepository.save(defaults);
                });
        return toPreferencesDto(prefs);
    }

    @Transactional
    public PreferencesDto updatePreferences(Authentication auth, PreferencesDto dto) {
        User user = getAuthenticatedUser(auth);
        UserPreferences prefs = preferencesRepository.findByUserUserId(user.getUserId())
                .orElseGet(() -> {
                    UserPreferences created = new UserPreferences();
                    created.setUser(user);
                    return created;
                });

        String theme = dto.getTheme().trim().toLowerCase();
        if (!theme.equals("light") && !theme.equals("dark") && !theme.equals("system")) {
            throw new BadRequestException("Theme must be light, dark, or system.");
        }

        prefs.setCurrency(dto.getCurrency().trim());
        prefs.setMonthStartDay(dto.getMonthStartDay());
        prefs.setBudgetAlerts(dto.getBudgetAlerts());
        prefs.setAlertThreshold(dto.getAlertThreshold());
        prefs.setPaymentReminders(dto.getPaymentReminders());
        prefs.setTheme(theme);

        return toPreferencesDto(preferencesRepository.save(prefs));
    }

    public UserProfileDto toProfileDto(User user) {
        return new UserProfileDto(
                user.getUserId(),
                user.getName(),
                user.getEmail(),
                user.getCollege(),
                user.getCourse(),
                user.getYear()
        );
    }

    public PreferencesDto toPreferencesDto(UserPreferences prefs) {
        PreferencesDto dto = new PreferencesDto();
        dto.setCurrency(prefs.getCurrency());
        dto.setMonthStartDay(prefs.getMonthStartDay());
        dto.setBudgetAlerts(prefs.getBudgetAlerts());
        dto.setAlertThreshold(prefs.getAlertThreshold());
        dto.setPaymentReminders(prefs.getPaymentReminders());
        dto.setTheme(prefs.getTheme());
        return dto;
    }
}
