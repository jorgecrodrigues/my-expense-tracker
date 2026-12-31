import { groupByMonth, type Expense } from "./dashboardMetrics";

export interface YearProjection {
  /** Scale applied to each previous-year month. */
  factor: number;
  /** Projected total for each month of the selected year (January to December). */
  monthly: number[];
  /**
   * Actual totals of completed months plus the projection of the current
   * month and any later months.
   */
  estimatedYearTotal: number;
}

const sum = (values: number[]) =>
  values.reduce((total, value) => total + value, 0);

/**
 * Number of months that have already finished in `year` as of `now`.
 * The current month is still in progress, so it is not included.
 */
export function completedMonthCount(year: number, now: Date): number {
  const currentYear = now.getFullYear();
  if (year < currentYear) return 12;
  if (year > currentYear) return 0;
  return now.getMonth();
}

/**
 * Projects spending for the current calendar year from last year's monthly
 * pattern, scaled by how this year's completed months compare with the same
 * months of the previous year.
 *
 * Returns null when the selected year is not the current year, when the
 * previous year has no spending, or when completed months cannot be scaled
 * because last year's matching months add up to zero.
 */
export function projectYearSpending(
  currentExpenses: Expense[],
  previousExpenses: Expense[],
  year: number,
  now: Date,
): YearProjection | null {
  if (year !== now.getFullYear()) return null;

  const previousMonthly = groupByMonth(previousExpenses, year - 1, now).map(
    (month) => month.total,
  );
  if (!previousMonthly.some((total) => total > 0)) return null;

  const currentMonthly = groupByMonth(currentExpenses, year, now).map(
    (month) => month.total,
  );
  const completed = completedMonthCount(year, now);
  const currentYtd = sum(currentMonthly.slice(0, completed));
  const previousYtd = sum(previousMonthly.slice(0, completed));

  let factor: number;
  if (completed === 0) {
    factor = 1;
  } else if (previousYtd === 0) {
    return null;
  } else {
    factor = currentYtd / previousYtd;
  }

  const monthly = previousMonthly.map((total) => total * factor);
  const estimatedYearTotal = currentYtd + sum(monthly.slice(completed));

  return { factor, monthly, estimatedYearTotal };
}
