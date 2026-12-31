// @vitest-environment jsdom
import React from "react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import { ChakraProvider, defaultSystem } from "@chakra-ui/react";

type ChartProps = {
  data: Record<string, number>[];
  series: Array<{ id: string; label: string; color: string }>;
  selectedMonthIndex?: number;
  onSelectMonth?: (monthIndex: number) => void;
  projection?: number[];
  showProjectionValues?: boolean;
};

const { chartProps } = vi.hoisted(() => ({
  chartProps: { current: null as ChartProps | null },
}));

vi.mock("./MonthlyStackedBarChart", () => ({
  default: (props: ChartProps) => {
    chartProps.current = props;
    return <div data-testid="stacked-chart" />;
  },
}));

import type { Id } from "../../../../convex/_generated/dataModel";
import type { Expense } from "@/features/Dashboard/utils/dashboardMetrics";
import MonthlyTrendChart from "./MonthlyTrendChart";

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

const expenses = [
  makeExpense({ amount: 100, paidAt: "2025-01-10T10:00" }),
  makeExpense({ amount: 300, category: "Food", date: "2025-03-01T10:00" }),
  makeExpense({ amount: 50, category: "Food", date: "2025-04-01T10:00" }),
];

beforeAll(() => {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

afterEach(() => {
  cleanup();
  chartProps.current = null;
});

function renderChart(
  props: Partial<React.ComponentProps<typeof MonthlyTrendChart>> = {},
) {
  return render(
    <ChakraProvider value={defaultSystem}>
      <MonthlyTrendChart
        expenses={expenses}
        year={2025}
        selectedMonthIndex={2}
        onSelectMonth={vi.fn()}
        now={NOW}
        {...props}
      />
    </ChakraProvider>,
  );
}

describe("MonthlyTrendChart", () => {
  it("shows a skeleton while loading", () => {
    renderChart({ expenses: undefined });
    expect(screen.getByText("Monthly overview · 2025")).toBeInTheDocument();
    expect(screen.queryByTestId("stacked-chart")).not.toBeInTheDocument();
  });

  it("shows an empty state when the year has no expenses", () => {
    renderChart({ expenses: [] });
    expect(
      screen.getByText("No expenses recorded in 2025."),
    ).toBeInTheDocument();
  });

  it("shows the year total and monthly average", () => {
    renderChart();
    const summary = screen
      .getByText(/Year total/)
      .textContent?.replace(/\s/g, " ");
    expect(summary).toBe("Year total R$ 450,00 · Monthly average R$ 150,00");
  });

  it("charts the months by status by default", () => {
    const onSelectMonth = vi.fn();
    renderChart({ onSelectMonth });

    expect(chartProps.current?.series.map((s) => s.id)).toEqual([
      "paid",
      "pending",
      "overdue",
    ]);
    expect(chartProps.current?.series.map((s) => s.color)).toEqual([
      "green.solid",
      "blue.solid",
      "red.solid",
    ]);
    expect(chartProps.current?.data[0]).toEqual({
      paid: 100,
      pending: 0,
      overdue: 0,
    });
    expect(chartProps.current?.data[2]).toEqual({
      paid: 0,
      pending: 0,
      overdue: 300,
    });
    expect(chartProps.current?.data[3]).toEqual({
      paid: 0,
      pending: 50,
      overdue: 0,
    });
    expect(chartProps.current?.selectedMonthIndex).toBe(2);

    chartProps.current?.onSelectMonth?.(5);
    expect(onSelectMonth).toHaveBeenCalledWith(5);
  });

  it("switches to the category view", () => {
    renderChart();
    fireEvent.click(screen.getByRole("button", { name: "By category" }));

    expect(chartProps.current?.series.map((s) => s.label)).toEqual([
      "Food",
      "Housing",
    ]);
    expect(chartProps.current?.data[0]).toEqual({ k1: 100 });
    expect(chartProps.current?.data[2]).toEqual({ k0: 300 });
  });

  it("shows the year-end projection from the previous year", async () => {
    const user = userEvent.setup();
    renderChart({
      previousYearExpenses: [
        makeExpense({ amount: 50, date: "2024-01-10T10:00" }),
        makeExpense({ amount: 50, date: "2024-02-10T10:00" }),
        makeExpense({ amount: 80, date: "2024-03-10T10:00" }),
        makeExpense({ amount: 20, date: "2024-04-10T10:00" }),
      ],
    });

    const summary = screen
      .getByText(/Year total/)
      .textContent?.replace(/\s/g, " ");
    // Jan+Feb this year: 100; last year: 100; factor 1. Completed 100 + Mar 80 + Apr 20.
    expect(summary).toBe(
      "Year total R$ 450,00 · Monthly average R$ 150,00 · Previous year projection R$ 200,00",
    );
    expect(chartProps.current?.projection?.slice(0, 4)).toEqual([
      50, 50, 80, 20,
    ]);
    expect(chartProps.current?.showProjectionValues).toBe(false);
    await user.click(
      screen.getByRole("checkbox", {
        name: "Show previous year projection values",
      }),
    );
    expect(chartProps.current?.showProjectionValues).toBe(true);
  });

  it("shows the previous-year projection for a future year", () => {
    renderChart({
      year: 2026,
      expenses: [makeExpense({ date: "2026-01-10T10:00", amount: 100 })],
      previousYearExpenses: [
        makeExpense({ amount: 80, date: "2025-01-10T10:00" }),
        makeExpense({ amount: 20, date: "2025-02-10T10:00" }),
      ],
    });

    expect(screen.getByText(/Year total/).textContent).toMatch(
      /Previous year projection/,
    );
    expect(chartProps.current?.projection?.slice(0, 2)).toEqual([80, 20]);
    expect(
      screen.getByRole("checkbox", {
        name: "Show previous year projection values",
      }),
    ).toBeInTheDocument();
  });

  it("hides the projection for a past year", () => {
    renderChart({
      year: 2024,
      expenses: [makeExpense({ date: "2024-01-10T10:00", amount: 100 })],
      previousYearExpenses: [
        makeExpense({ amount: 80, date: "2023-01-10T10:00" }),
      ],
    });
    expect(screen.getByText(/Year total/).textContent).not.toMatch(
      /Previous year projection/,
    );
    expect(chartProps.current?.projection).toBeUndefined();
    expect(
      screen.queryByRole("checkbox", {
        name: "Show previous year projection values",
      }),
    ).not.toBeInTheDocument();
  });
});
