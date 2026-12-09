package com.budgetbuddy.entity;

import jakarta.persistence.*;

/**
 * JPA Entity mapping to the 'user_preferences' table.
 */
@Entity
@Table(name = "user_preferences")
public class UserPreferences {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "pref_id")
    private Long prefId;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private User user;

    @Column(nullable = false, length = 10)
    private String currency = "₹";

    @Column(name = "month_start_day", nullable = false)
    private Integer monthStartDay = 1;

    @Column(name = "budget_alerts", nullable = false)
    private Boolean budgetAlerts = true;

    @Column(name = "alert_threshold", nullable = false)
    private Integer alertThreshold = 80;

    @Column(name = "payment_reminders", nullable = false)
    private Boolean paymentReminders = true;

    @Column(nullable = false, length = 20)
    private String theme = "system";

    public UserPreferences() {}

    public Long getPrefId() { return prefId; }
    public void setPrefId(Long prefId) { this.prefId = prefId; }

    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }

    public String getCurrency() { return currency; }
    public void setCurrency(String currency) { this.currency = currency; }

    public Integer getMonthStartDay() { return monthStartDay; }
    public void setMonthStartDay(Integer monthStartDay) { this.monthStartDay = monthStartDay; }

    public Boolean getBudgetAlerts() { return budgetAlerts; }
    public void setBudgetAlerts(Boolean budgetAlerts) { this.budgetAlerts = budgetAlerts; }

    public Integer getAlertThreshold() { return alertThreshold; }
    public void setAlertThreshold(Integer alertThreshold) { this.alertThreshold = alertThreshold; }

    public Boolean getPaymentReminders() { return paymentReminders; }
    public void setPaymentReminders(Boolean paymentReminders) { this.paymentReminders = paymentReminders; }

    public String getTheme() { return theme; }
    public void setTheme(String theme) { this.theme = theme; }
}
