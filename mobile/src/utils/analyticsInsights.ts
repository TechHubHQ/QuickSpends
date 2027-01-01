import { differenceInCalendarDays, endOfDay, startOfDay, subDays } from "date-fns";
import type { CashFlowData } from "../hooks/useAnalytics";

export function previousAnalyticsPeriod(start: Date, end: Date) {
  const days = differenceInCalendarDays(end, start) + 1;
  return {
    start: startOfDay(subDays(start, days)),
    end: endOfDay(subDays(start, 1)),
  };
}

export function comparisonBarWidths(current: number, previous: number): [number, number] {
  const amounts = [Math.max(0, current), Math.max(0, previous)];
  const maximum = Math.max(...amounts);
  return maximum > 0 ? [amounts[0] / maximum * 100, amounts[1] / maximum * 100] : [0, 0];
}

export function cashFlowDayAtPosition(locationX: number, width: number, dayCount: number) {
  const progress = Math.max(0, Math.min(1, (locationX / width * 300 - 4) / 292));
  return Math.max(0, Math.min(dayCount - 1, Math.round(progress * dayCount) - 1));
}

export function ringSegmentAtPosition(x: number, y: number, values: number[]) {
  const dx = x - 52;
  const dy = y - 52;
  const distance = Math.hypot(dx, dy);
  const total = values.reduce((sum, value) => sum + value, 0);
  if (distance < 30 || distance > 50 || total <= 0) return null;

  const angle = (Math.atan2(dx, -dy) + 2 * Math.PI) % (2 * Math.PI);
  const position = angle / (2 * Math.PI) * total;
  let end = 0;
  for (let index = 0; index < values.length; index++) {
    end += values[index];
    if (values[index] > 0 && position < end) return index;
  }
  return null;
}

export function summarizeCashFlow(current: CashFlowData[], previous: CashFlowData[]) {
  const weekdayTotals = Array.from({ length: 7 }, () => 0);
  let income = 0;
  let expense = 0;
  const cumulative = [{ income: 0, expense: 0, net: 0 }];

  for (const day of current) {
    const weekday = (new Date(day.fullDate).getDay() + 6) % 7;
    weekdayTotals[weekday] += day.expense;
    income += day.income;
    expense += day.expense;
    cumulative.push({ income, expense, net: income - expense });
  }

  const previousExpense = previous.reduce((total, day) => total + day.expense, 0);
  return {
    weekdayTotals,
    cumulative,
    income,
    expense,
    previousExpense,
    changePercent: previousExpense > 0 ? ((expense - previousExpense) / previousExpense) * 100 : null,
  };
}
