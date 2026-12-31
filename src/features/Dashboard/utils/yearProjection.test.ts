import { describe, expect, it } from "vitest";
import type { Id } from "../../../../convex/_generated/dataModel";
import type { Expense } from "./dashboardMetrics";
import { completedMonthCount, projectYearSpending } from "./yearProjection";

const NOW = new Date(2025, 2, 15, 12, 0);

function makeExpense(overrides: Partial<Expense> = {}): Expense {
  return {
    _id: "exp1" as Id<"expenses">,
    _creationTime: 0,
    userId: "user1" as Id<"users">,
    name: "Rent",
    amount: 100,
    category: "Housing",
    date: "2025-01-10T10:00",
    ...overrides,
  };
}

describe("completedMonthCount", () => {
  it("counts months before the current month of the selected year", () => {
    expect(completedMonthCount(2025, NOW)).toBe(2);
  });

  it("counts every month of a finished year", () => {
    expect(completedMonthCount(2024, NOW)).toBe(12);
  });

  it("counts no months of a future year", () => {
    expect(completedMonthCount(2026, NOW)).toBe(0);
  });
});

describe("projectYearSpending", () => {
  const previousYear = [
    makeExpense({ amount: 100, date: "2024-01-10T10:00" }),
    makeExpense({ amount: 100, date: "2024-02-10T10:00" }),
    makeExpense({ amount: 200, date: "2024-03-10T10:00" }),
    makeExpense({ amount: 50, date: "2024-04-10T10:00" }),
  ];

  it("returns null for a past year", () => {
    expect(projectYearSpending([], previousYear, 2024, NOW)).toBeNull();
  });

  it("uses last year's pattern unscaled for a future year", () => {
    const projection = projectYearSpending(
      [makeExpense({ amount: 40, date: "2026-01-05T10:00" })],
      [
        makeExpense({ amount: 100, date: "2025-01-10T10:00" }),
        makeExpense({ amount: 100, date: "2025-02-10T10:00" }),
        makeExpense({ amount: 200, date: "2025-03-10T10:00" }),
        makeExpense({ amount: 50, date: "2025-04-10T10:00" }),
      ],
      2026,
      NOW,
    );

    expect(projection?.factor).toBe(1);
    expect(projection?.monthly.slice(0, 4)).toEqual([100, 100, 200, 50]);
    expect(projection?.estimatedYearTotal).toBe(450);
  });

  it("returns null when the previous year has no spending", () => {
    expect(
      projectYearSpending(
        [makeExpense({ amount: 80, date: "2025-01-10T10:00" })],
        [],
        2025,
        NOW,
      ),
    ).toBeNull();
  });

  it("returns null when last year's completed months add up to zero", () => {
    expect(
      projectYearSpending(
        [makeExpense({ amount: 80, date: "2025-01-10T10:00" })],
        [makeExpense({ amount: 200, date: "2024-03-10T10:00" })],
        2025,
        NOW,
      ),
    ).toBeNull();
  });

  it("uses last year's pattern unscaled in January", () => {
    const january = new Date(2025, 0, 10, 12, 0);
    const projection = projectYearSpending(
      [makeExpense({ amount: 40, date: "2025-01-05T10:00" })],
      previousYear,
      2025,
      january,
    );

    expect(projection?.factor).toBe(1);
    expect(projection?.monthly.slice(0, 4)).toEqual([100, 100, 200, 50]);
    expect(projection?.estimatedYearTotal).toBe(450);
  });

  it("scales remaining months by the year-to-date change", () => {
    const currentYear = [
      makeExpense({ amount: 150, date: "2025-01-10T10:00" }),
      makeExpense({ amount: 150, date: "2025-02-10T10:00" }),
      makeExpense({ amount: 90, date: "2025-03-10T10:00" }),
    ];

    const projection = projectYearSpending(
      currentYear,
      previousYear,
      2025,
      NOW,
    );

    // Jan+Feb this year: 300; last year: 200; factor 1.5
    expect(projection?.factor).toBe(1.5);
    expect(projection?.monthly.slice(0, 4)).toEqual([150, 150, 300, 75]);
    // Completed actuals 300 + projected March 300 + April 75
    expect(projection?.estimatedYearTotal).toBe(675);
  });
});
