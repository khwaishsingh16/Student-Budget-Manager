package com.budgetbuddy.repository;

import com.budgetbuddy.entity.Reminder;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface ReminderRepository extends JpaRepository<Reminder, Long> {
    List<Reminder> findByUserUserIdOrderByDueDateAscReminderIdAsc(Long userId);
    Optional<Reminder> findByReminderIdAndUserUserId(Long reminderId, Long userId);
}
