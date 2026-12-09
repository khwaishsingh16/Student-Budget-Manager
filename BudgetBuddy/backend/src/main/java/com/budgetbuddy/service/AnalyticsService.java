package com.budgetbuddy.service;

import com.budgetbuddy.dto.*;
import com.budgetbuddy.entity.Expense;
import com.budgetbuddy.entity.Plan;
import com.budgetbuddy.entity.User;
import com.budgetbuddy.entity.UserPreferences;
import com.budgetbuddy.repository.ExpenseRepository;
import com.budgetbuddy.repository.PlanRepository;
import com.budgetbuddy.repository.ReminderRepository;
import com.budgetbuddy.repository.UserPreferencesRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.YearMonth;
import java.util.*;

/**
 * Calculates Dashboard summaries, Budget Progress bars, and Next-Month budget suggestions.
 */
@Service
public class AnalyticsService {

    private final PlanRepository planRepository;
    private final ExpenseRepository expenseRepository;
    private final ReminderRepository reminderRepository;
    private final UserPreferencesRepository preferencesRepository;
    private final PlanService planService;
    private final ExpenseService expenseService;
    private final ReminderService reminderService;

    public AnalyticsService(
            PlanRepository planRepository,
            ExpenseRepository expenseRepository,
            ReminderRepository reminderRepository,
            UserPreferencesRepository preferencesRepository,
            PlanService planService,
            ExpenseService expenseService,
            ReminderService reminderService) {
        this.planRepository = planRepository;
        this.expenseRepository = expenseRepository;
        this.reminderRepository = reminderRepository;
        this.preferencesRepository = preferencesRepository;
        this.planService = planService;
        this.expenseService = expenseService;
        this.reminderService = reminderService;
    }

    public DashboardSummaryResponse getDashboardSummary(User user, String monthParam) {
        String month = planService.normalizeMonth(monthParam);
        YearMonth selectedYm = YearMonth.parse(month);

        List<Plan> allPlans = planRepository.findByUserUserIdOrderByMonthDesc(user.getUserId());
        List<Expense> allExpenses = expenseRepository.findByUserUserIdOrderByExpenseDateDescExpenseIdDesc(user.getUserId());

        BigDecimal totalAllIncome = allPlans.stream()
                .map(Plan::getIncome)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalAllExpenses = allExpenses.stream()
                .map(Expense::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalBalance = totalAllIncome.subtract(totalAllExpenses);

        PlanResponse currentPlan = planService.getPlan(user, month);
        BigDecimal monthlyIncome = currentPlan.getIncome();

        List<Expense> monthExpenses = allExpenses.stream()
                .filter(e -> YearMonth.from(e.getExpenseDate()).equals(selectedYm))
                .toList();

        BigDecimal monthlyExpenses = monthExpenses.stream()
                .map(Expense::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal savings = monthlyIncome.subtract(monthlyExpenses);
        BigDecimal totalBudgetLimit = currentPlan.getTotalBudgeted();

        double budgetUsedPercent = totalBudgetLimit.compareTo(BigDecimal.ZERO) > 0
                ? monthlyExpenses.multiply(BigDecimal.valueOf(100))
                .divide(totalBudgetLimit, 1, RoundingMode.HALF_UP)
                .doubleValue()
                : 0.0;

        // Build last 6 months trend for bar chart
        List<DashboardSummaryResponse.MonthlyExpensePoint> monthlyTrend = new ArrayList<>();
        for (int i = 5; i >= 0; i--) {
            YearMonth ym = selectedYm.minusMonths(i);
            BigDecimal sum = allExpenses.stream()
                    .filter(e -> YearMonth.from(e.getExpenseDate()).equals(ym))
                    .map(Expense::getAmount)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            monthlyTrend.add(new DashboardSummaryResponse.MonthlyExpensePoint(ym.toString(), sum));
        }

        // Category breakdown for pie chart
        Map<String, BigDecimal> categoryBreakdown = new LinkedHashMap<>();
        for (String cat : PlanService.DEFAULT_CATEGORIES) {
            categoryBreakdown.put(cat, BigDecimal.ZERO);
        }
        for (Expense e : monthExpenses) {
            categoryBreakdown.merge(e.getCategory(), e.getAmount(), BigDecimal::add);
        }

        // Last 5 transactions
        List<ExpenseResponse> recentTransactions = allExpenses.stream()
                .limit(5)
                .map(expenseService::toResponse)
                .toList();

        // Next 3 pending upcoming payments
        List<ReminderResponse> upcomingPayments = reminderRepository
                .findByUserUserIdOrderByDueDateAscReminderIdAsc(user.getUserId())
                .stream()
                .filter(r -> !"PAID".equalsIgnoreCase(r.getStatus()))
                .limit(3)
                .map(reminderService::toResponse)
                .toList();

        return new DashboardSummaryResponse(
                month,
                totalBalance,
                monthlyIncome,
                monthlyExpenses,
                savings,
                totalBudgetLimit,
                budgetUsedPercent,
                monthlyTrend,
                categoryBreakdown,
                recentTransactions,
                upcomingPayments
        );
    }

    public ProgressResponse getProgress(User user, String monthParam) {
        String month = planService.normalizeMonth(monthParam);
        YearMonth ym = YearMonth.parse(month);

        PlanResponse plan = planService.getPlan(user, month);
        int alertThreshold = preferencesRepository.findByUserUserId(user.getUserId())
                .map(UserPreferences::getAlertThreshold)
                .orElse(80);

        List<Expense> monthExpenses = expenseRepository.findFilteredExpenses(
                user.getUserId(), ym.atDay(1), ym.atEndOfMonth(), null, null);

        Map<String, BigDecimal> spentByCat = new HashMap<>();
        for (Expense e : monthExpenses) {
            spentByCat.merge(e.getCategory(), e.getAmount(), BigDecimal::add);
        }

        List<ProgressResponse.CategoryProgress> items = new ArrayList<>();
        BigDecimal totalSpent = BigDecimal.ZERO;

        for (String cat : PlanService.DEFAULT_CATEGORIES) {
            BigDecimal limit = plan.getCategories().getOrDefault(cat, BigDecimal.ZERO);
            BigDecimal spent = spentByCat.getOrDefault(cat, BigDecimal.ZERO);
            totalSpent = totalSpent.add(spent);
            BigDecimal remaining = limit.subtract(spent);

            double pct = 0.0;
            if (limit.compareTo(BigDecimal.ZERO) > 0) {
                pct = spent.multiply(BigDecimal.valueOf(100))
                        .divide(limit, 1, RoundingMode.HALF_UP)
                        .doubleValue();
            } else if (spent.compareTo(BigDecimal.ZERO) > 0) {
                pct = 100.0;
            }

            String status = "normal";
            if ((limit.compareTo(BigDecimal.ZERO) > 0 && spent.compareTo(limit) > 0) ||
                (limit.compareTo(BigDecimal.ZERO) == 0 && spent.compareTo(BigDecimal.ZERO) > 0)) {
                status = "over";
            } else if (pct >= alertThreshold) {
                status = "warning";
            }

            items.add(new ProgressResponse.CategoryProgress(cat, limit, spent, remaining, pct, status));
        }

        BigDecimal remainingBalance = plan.getIncome().subtract(totalSpent);
        return new ProgressResponse(
                month,
                plan.getIncome(),
                plan.getTotalBudgeted(),
                totalSpent,
                remainingBalance,
                alertThreshold,
                items
        );
    }

    public SuggestionResponse getNextMonthSuggestion(User user, String monthParam) {
        String currentMonth = planService.normalizeMonth(monthParam);
        YearMonth currentYm = YearMonth.parse(currentMonth);
        String nextMonth = currentYm.plusMonths(1).toString();

        PlanResponse currentPlan = planService.getPlan(user, currentMonth);
        List<Expense> allExpenses = expenseRepository.findByUserUserIdOrderByExpenseDateDescExpenseIdDesc(user.getUserId());

        Map<String, BigDecimal> currentMonthSpent = new HashMap<>();
        Map<String, List<BigDecimal>> historicalTotalsByCat = new HashMap<>();

        // Collect monthly totals per category across active months for average calculation
        Map<YearMonth, Map<String, BigDecimal>> byMonthCat = new HashMap<>();
        for (Expense e : allExpenses) {
            YearMonth ym = YearMonth.from(e.getExpenseDate());
            byMonthCat.computeIfAbsent(ym, k -> new HashMap<>())
                    .merge(e.getCategory(), e.getAmount(), BigDecimal::add);
            if (ym.equals(currentYm)) {
                currentMonthSpent.merge(e.getCategory(), e.getAmount(), BigDecimal::add);
            }
        }

        for (Map<String, BigDecimal> catMap : byMonthCat.values()) {
            for (String cat : PlanService.DEFAULT_CATEGORIES) {
                BigDecimal val = catMap.getOrDefault(cat, BigDecimal.ZERO);
                if (val.compareTo(BigDecimal.ZERO) > 0) {
                    historicalTotalsByCat.computeIfAbsent(cat, k -> new ArrayList<>()).add(val);
                }
            }
        }

        List<SuggestionResponse.CategorySuggestion> suggestions = new ArrayList<>();
        BigDecimal totalSuggested = BigDecimal.ZERO;

        for (String cat : PlanService.DEFAULT_CATEGORIES) {
            BigDecimal currentLimit = currentPlan.getCategories().getOrDefault(cat, BigDecimal.ZERO);
            BigDecimal spentThisMonth = currentMonthSpent.getOrDefault(cat, BigDecimal.ZERO);

            List<BigDecimal> history = historicalTotalsByCat.getOrDefault(cat, List.of());
            BigDecimal baseAverage;
            if (!history.isEmpty()) {
                BigDecimal sum = history.stream().reduce(BigDecimal.ZERO, BigDecimal::add);
                baseAverage = sum.divide(BigDecimal.valueOf(history.size()), 2, RoundingMode.HALF_UP);
            } else {
                baseAverage = spentThisMonth;
            }

            // Suggest average spending + 10% buffer (or keep current limit if no spending logged yet)
            BigDecimal suggested = baseAverage.compareTo(BigDecimal.ZERO) > 0
                    ? baseAverage.multiply(new BigDecimal("1.10")).setScale(2, RoundingMode.HALF_UP)
                    : currentLimit;

            boolean overBudget = (currentLimit.compareTo(BigDecimal.ZERO) > 0 && spentThisMonth.compareTo(currentLimit) > 0);
            totalSuggested = totalSuggested.add(suggested);

            suggestions.add(new SuggestionResponse.CategorySuggestion(
                    cat, currentLimit, spentThisMonth, suggested, overBudget));
        }

        return new SuggestionResponse(
                currentMonth,
                nextMonth,
                currentPlan.getIncome(),
                totalSuggested,
                suggestions
        );
    }

    @Transactional
    public PlanResponse acceptSuggestion(User user, PlanRequest req) {
        return planService.savePlan(user, req);
    }
}
