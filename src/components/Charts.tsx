import { useEffect, useRef } from "react";
import {
  Chart,
  BarController,
  BarElement,
  CategoryScale,
  LinearScale,
  DoughnutController,
  ArcElement,
  Tooltip,
  Legend,
} from "chart.js";

Chart.register(
  BarController,
  BarElement,
  CategoryScale,
  LinearScale,
  DoughnutController,
  ArcElement,
  Tooltip,
  Legend
);

function readCssColors() {
  const s = getComputedStyle(document.documentElement);
  return {
    text: s.getPropertyValue("--text").trim() || "#064E3B",
    muted: s.getPropertyValue("--text-muted").trim() || "#4B6B60",
    border: s.getPropertyValue("--border").trim() || "#D1FAE5",
    primary: s.getPropertyValue("--primary").trim() || "#10B981",
    income: s.getPropertyValue("--income").trim() || "#10B981",
    expense: s.getPropertyValue("--expense").trim() || "#EF4444",
    warning: s.getPropertyValue("--warning").trim() || "#F59E0B",
    surface: s.getPropertyValue("--surface").trim() || "#FFFFFF",
  };
}

export function MonthlyTrendChart({
  data,
  themeTick,
}: {
  data: { month: string; total: number }[];
  themeTick: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!canvasRef.current) return;
    const c = readCssColors();
    const chart = new Chart(canvasRef.current, {
      type: "bar",
      data: {
        labels: data.map((d) => d.month),
        datasets: [
          {
            label: "Monthly Expenses",
            data: data.map((d) => d.total),
            backgroundColor: c.primary,
            borderRadius: 6,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { labels: { color: c.text } } },
        scales: {
          x: { ticks: { color: c.muted }, grid: { color: c.border } },
          y: { beginAtZero: true, ticks: { color: c.muted }, grid: { color: c.border } },
        },
      },
    });
    return () => chart.destroy();
  }, [data, themeTick]);

  return <canvas ref={canvasRef} />;
}

export function CategoryPieChart({
  breakdown,
  currency,
  themeTick,
}: {
  breakdown: Record<string, number>;
  currency: string;
  themeTick: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!canvasRef.current) return;
    const c = readCssColors();
    const labels = Object.keys(breakdown);
    const values = labels.map((k) => Number(breakdown[k] || 0));
    const total = values.reduce((a, b) => a + b, 0);
    const hasValues = total > 0;

    const chartLabels = hasValues
      ? labels.map((l, idx) => {
          const pct = total > 0 ? ((values[idx] / total) * 100).toFixed(1) : "0.0";
          return `${l} (${pct}%)`;
        })
      : ["No expenses logged"];

    const chart = new Chart(canvasRef.current, {
      type: "doughnut",
      data: {
        labels: chartLabels,
        datasets: [
          {
            data: hasValues ? values : [1],
            backgroundColor: hasValues
              ? [c.primary, c.income, c.warning, c.expense, "#38BDF8", "#A855F7"]
              : [c.border],
            borderColor: c.surface,
            borderWidth: 2,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: "bottom",
            labels: { color: c.text },
          },
          tooltip: {
            callbacks: {
              label(ctx) {
                if (!hasValues) return "No expenses logged";
                const rawVal = Number(ctx.raw || 0);
                const pct = total > 0 ? ((rawVal / total) * 100).toFixed(1) : "0.0";
                const baseLabel = labels[ctx.dataIndex] || ctx.label;
                return `${baseLabel}: ${currency}${rawVal.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} (${pct}%)`;
              },
            },
          },
        },
      },
    });
    return () => chart.destroy();
  }, [breakdown, currency, themeTick]);

  return <canvas ref={canvasRef} />;
}

export function BudgetVsSpentChart({
  categories,
  themeTick,
}: {
  categories: { category: string; budgetLimit: number; spent: number }[];
  themeTick: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!canvasRef.current) return;
    const c = readCssColors();
    const chart = new Chart(canvasRef.current, {
      type: "bar",
      data: {
        labels: categories.map((x) => x.category),
        datasets: [
          {
            label: "Budget Limit",
            data: categories.map((x) => x.budgetLimit),
            backgroundColor: c.primary,
            borderRadius: 6,
          },
          {
            label: "Spent",
            data: categories.map((x) => x.spent),
            backgroundColor: c.expense,
            borderRadius: 6,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { labels: { color: c.text } } },
        scales: {
          x: { ticks: { color: c.muted }, grid: { color: c.border } },
          y: { beginAtZero: true, ticks: { color: c.muted }, grid: { color: c.border } },
        },
      },
    });
    return () => chart.destroy();
  }, [categories, themeTick]);

  return <canvas ref={canvasRef} />;
}
