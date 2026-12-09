package com.budgetbuddy.dto;

public class AuthResponse {
    private String token;
    private UserProfileDto user;
    private PreferencesDto preferences;

    public AuthResponse(String token, UserProfileDto user, PreferencesDto preferences) {
        this.token = token;
        this.user = user;
        this.preferences = preferences;
    }

    public String getToken() { return token; }
    public UserProfileDto getUser() { return user; }
    public PreferencesDto getPreferences() { return preferences; }
}
