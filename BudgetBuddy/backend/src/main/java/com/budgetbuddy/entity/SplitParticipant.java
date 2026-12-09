package com.budgetbuddy.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;

@Entity
@Table(name = "split_participants")
public class SplitParticipant {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "participant_id")
    private Long participantId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "split_id", nullable = false)
    private SplitExpense splitExpense;

    @Column(nullable = false, length = 100)
    private String name;

    @Column(name = "share_amount", nullable = false, precision = 12, scale = 2)
    private BigDecimal shareAmount;

    @Column(nullable = false)
    private Boolean settled = false;

    public Long getParticipantId() { return participantId; }
    public void setParticipantId(Long participantId) { this.participantId = participantId; }

    public SplitExpense getSplitExpense() { return splitExpense; }
    public void setSplitExpense(SplitExpense splitExpense) { this.splitExpense = splitExpense; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public BigDecimal getShareAmount() { return shareAmount; }
    public void setShareAmount(BigDecimal shareAmount) { this.shareAmount = shareAmount; }

    public Boolean getSettled() { return settled; }
    public void setSettled(Boolean settled) { this.settled = settled; }
}
