package com.budgetbuddy.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public class SplitResponse {

    public static class ParticipantDto {
        private Long participantId;
        private String name;
        private BigDecimal shareAmount;
        private boolean settled;

        public ParticipantDto(Long participantId, String name, BigDecimal shareAmount, boolean settled) {
            this.participantId = participantId;
            this.name = name;
            this.shareAmount = shareAmount;
            this.settled = settled;
        }

        public Long getParticipantId() { return participantId; }
        public String getName() { return name; }
        public BigDecimal getShareAmount() { return shareAmount; }
        public boolean isSettled() { return settled; }
    }

    private Long splitId;
    private String title;
    private BigDecimal totalAmount;
    private String category;
    private LocalDate splitDate;
    private String paidBy;
    private List<ParticipantDto> participants;

    public SplitResponse(Long splitId, String title, BigDecimal totalAmount, String category,
                         LocalDate splitDate, String paidBy, List<ParticipantDto> participants) {
        this.splitId = splitId;
        this.title = title;
        this.totalAmount = totalAmount;
        this.category = category;
        this.splitDate = splitDate;
        this.paidBy = paidBy;
        this.participants = participants;
    }

    public Long getSplitId() { return splitId; }
    public String getTitle() { return title; }
    public BigDecimal getTotalAmount() { return totalAmount; }
    public String getCategory() { return category; }
    public LocalDate getSplitDate() { return splitDate; }
    public String getPaidBy() { return paidBy; }
    public List<ParticipantDto> getParticipants() { return participants; }
}
