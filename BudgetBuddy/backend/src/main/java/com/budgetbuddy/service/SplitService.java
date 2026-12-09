package com.budgetbuddy.service;

import com.budgetbuddy.dto.SplitRequest;
import com.budgetbuddy.dto.SplitResponse;
import com.budgetbuddy.entity.SplitExpense;
import com.budgetbuddy.entity.SplitParticipant;
import com.budgetbuddy.entity.User;
import com.budgetbuddy.exception.ResourceNotFoundException;
import com.budgetbuddy.repository.SplitExpenseRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

@Service
public class SplitService {

    private final SplitExpenseRepository splitRepository;

    public SplitService(SplitExpenseRepository splitRepository) {
        this.splitRepository = splitRepository;
    }

    public List<SplitResponse> getSplits(User user) {
        return splitRepository.findByUserUserIdOrderBySplitDateDescSplitIdDesc(user.getUserId())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public SplitResponse createSplit(User user, SplitRequest req) {
        SplitExpense split = new SplitExpense();
        split.setUser(user);
        split.setTitle(req.getTitle().trim());
        split.setTotalAmount(req.getTotalAmount());
        split.setCategory(req.getCategory().trim());
        split.setSplitDate(req.getSplitDate());
        split.setPaidBy(req.getPaidBy().trim());

        int count = req.getParticipants().size();
        BigDecimal equalShare = req.getTotalAmount().divide(BigDecimal.valueOf(count), 2, RoundingMode.HALF_UP);

        for (SplitRequest.ParticipantInput pIn : req.getParticipants()) {
            SplitParticipant p = new SplitParticipant();
            p.setSplitExpense(split);
            p.setName(pIn.getName().trim());
            BigDecimal share = ("custom".equalsIgnoreCase(req.getSplitMode()) && pIn.getShareAmount() != null)
                    ? pIn.getShareAmount()
                    : equalShare;
            p.setShareAmount(share);
            boolean isPayer = p.getName().equalsIgnoreCase(split.getPaidBy());
            p.setSettled(pIn.getSettled() != null ? pIn.getSettled() : isPayer);
            split.getParticipants().add(p);
        }

        return toResponse(splitRepository.save(split));
    }

    @Transactional
    public SplitResponse toggleSettled(User user, Long splitId, Long participantId) {
        SplitExpense split = splitRepository.findBySplitIdAndUserUserId(splitId, user.getUserId())
                .orElseThrow(() -> new ResourceNotFoundException("Shared expense not found."));

        SplitParticipant target = split.getParticipants().stream()
                .filter(p -> p.getParticipantId().equals(participantId))
                .findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("Participant not found."));

        target.setSettled(!Boolean.TRUE.equals(target.getSettled()));
        return toResponse(splitRepository.save(split));
    }

    @Transactional
    public void deleteSplit(User user, Long splitId) {
        SplitExpense split = splitRepository.findBySplitIdAndUserUserId(splitId, user.getUserId())
                .orElseThrow(() -> new ResourceNotFoundException("Shared expense not found."));
        splitRepository.delete(split);
    }

    private SplitResponse toResponse(SplitExpense s) {
        List<SplitResponse.ParticipantDto> parts = s.getParticipants().stream()
                .map(p -> new SplitResponse.ParticipantDto(
                        p.getParticipantId(),
                        p.getName(),
                        p.getShareAmount(),
                        Boolean.TRUE.equals(p.getSettled())
                ))
                .toList();
        return new SplitResponse(
                s.getSplitId(),
                s.getTitle(),
                s.getTotalAmount(),
                s.getCategory(),
                s.getSplitDate(),
                s.getPaidBy(),
                parts
        );
    }
}
