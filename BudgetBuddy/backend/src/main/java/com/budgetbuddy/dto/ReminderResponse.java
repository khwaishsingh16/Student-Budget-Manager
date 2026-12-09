package com.budgetbuddy.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public class ReminderResponse {
    private Long reminderId;
    private String title;
    private BigDecimal amount;
    private LocalDate dueDate;
    private String category;
    private String repeatType;
    private String status;
    private String urgency; // "overdue", "soon", "upcoming", "paid"

    public ReminderResponse(Long reminderId, String title, BigDecimal amount, LocalDate dueDate,
                            String category, String repeatType, String status, String urgency) {
        this.reminderId = reminderId;
        this.title = title;
        this.amount = amount;
        this.dueDate = dueDate;
        this.category = category;
        this.repeatType = repeatType;
        this.status = status;
        this.urgency = urgency;
    }

    public Long getReminderId() { return reminderId; }
    public String getTitle() { return title; }
    public BigDecimal getAmount() { return amount; }
    public LocalDate getDueDate() { return dueDate; }
    public String getCategory() { return category; }
    public String getRepeatType() { return repeatType; }
    public String getStatus() { return status; }
    public String getUrgency() { return urgency; }
}
