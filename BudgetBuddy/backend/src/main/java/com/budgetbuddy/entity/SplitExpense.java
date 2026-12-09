package com.budgetbuddy.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "split_expenses")
public class SplitExpense {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "split_id")
    private Long splitId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false, length = 150)
    private String title;

    @Column(name = "total_amount", nullable = false, precision = 12, scale = 2)
    private BigDecimal totalAmount;

    @Column(nullable = false, length = 50)
    private String category;

    @Column(name = "split_date", nullable = false)
    private LocalDate splitDate;

    @Column(name = "paid_by", nullable = false, length = 100)
    private String paidBy = "Me";

    @OneToMany(mappedBy = "splitExpense", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<SplitParticipant> participants = new ArrayList<>();

    public Long getSplitId() { return splitId; }
    public void setSplitId(Long splitId) { this.splitId = splitId; }

    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }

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

    public List<SplitParticipant> getParticipants() { return participants; }
    public void setParticipants(List<SplitParticipant> participants) { this.participants = participants; }
}
