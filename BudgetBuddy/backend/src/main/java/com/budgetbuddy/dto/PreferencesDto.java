package com.budgetbuddy.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public class PreferencesDto {

    @NotBlank(message = "Currency symbol is required")
    private String currency;

    @NotNull
    @Min(value = 1, message = "Month start day must be between 1 and 28")
    @Max(value = 28, message = "Month start day must be between 1 and 28")
    private Integer monthStartDay;

    @NotNull
    private Boolean budgetAlerts;

    @NotNull
    @Min(value = 50, message = "Alert threshold must be at least 50%")
    @Max(value = 100, message = "Alert threshold cannot exceed 100%")
    private Integer alertThreshold;

    @NotNull
    private Boolean paymentReminders;

    @NotBlank(message = "Theme is required")
    private String theme;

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
