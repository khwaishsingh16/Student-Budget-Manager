package com.budgetbuddy.repository;

import com.budgetbuddy.entity.UserPreferences;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface UserPreferencesRepository extends JpaRepository<UserPreferences, Long> {
    Optional<UserPreferences> findByUserUserId(Long userId);
}
