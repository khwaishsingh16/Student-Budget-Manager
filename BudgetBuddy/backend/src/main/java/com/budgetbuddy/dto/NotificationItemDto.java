package com.budgetbuddy.dto;

public class NotificationItemDto {
    private String id;
    private String kind; // "budget" or "reminder"
    private String severity; // "danger", "warning", "info"
    private String title;
    private String message;
    private String targetPage;

    public NotificationItemDto(String id, String kind, String severity, String title, String message, String targetPage) {
        this.id = id;
        this.kind = kind;
        this.severity = severity;
        this.title = title;
        this.message = message;
        this.targetPage = targetPage;
    }

    public String getId() { return id; }
    public String getKind() { return kind; }
    public String getSeverity() { return severity; }
    public String getTitle() { return title; }
    public String getMessage() { return message; }
    public String getTargetPage() { return targetPage; }
}
