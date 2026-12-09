package com.budgetbuddy.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public class SplitRequest {

    public static class ParticipantInput {
        @NotBlank(message = "Participant name is required")
        private String name;

        private BigDecimal shareAmount;
        private Boolean settled;

        public String getName() { return name; }
        public void setName(String name) { this.name = name; }

        public BigDecimal getShareAmount() { return shareAmount; }
        public void setShareAmount(BigDecimal shareAmount) { this.shareAmount = shareAmount; }

        public Boolean getSettled() { return settled; }
        public void setSettled(Boolean settled) { this.settled = settled; }
    }

    @NotBlank(message = "Title is required")
    private String title;

    @NotNull(message = "Total amount is required")
    @DecimalMin(value = "0.01", message = "Total amount must be greater than zero")
    private BigDecimal totalAmount;

    @NotBlank(message = "Category is required")
    private String category;

    @NotNull(message = "Date is required")
    private LocalDate splitDate;

    @NotBlank(message = "Paid by is required")
    private String paidBy;

    private String splitMode = "equal"; // equal or custom

    @NotEmpty(message = "At least one participant is required")
    private List<ParticipantInput> participants;

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public BigDecimal getTotalAmount() { return totalAmount; }
    public void setTotalAmount(BigDecimal totalAmount) { this.totalAmount = totalAmount; }

    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }

    public LocalDate getSplitDate() { return splitDate; }
    public void setSplitDate(LocalDate splitDate) { this.splitDate = splitDate; }

    public String getPaidBy() { return paidBy; }
    public void setPaidBy(String paidBy) { this.paidBy = paidBy; }

    public String getSplitMode() { return splitMode; }
    public void setSplitMode(String splitMode) { this.splitMode = splitMode; }

    public List<ParticipantInput> getParticipants() { return participants; }
    public void setParticipants(List<ParticipantInput> participants) { this.participants = participants; }
}
