// @vitest-environment jsdom
import React from "react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import { ChakraProvider, defaultSystem } from "@chakra-ui/react";

type ChartProps = {
  data: Record<string, number>[];
  series: Array<{ id: string; label: string }>;
  selectedMonthIndex?: number;
  onSelectMonth?: (monthIndex: number) => void;
  projection?: number[];
  showLegend?: boolean;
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
import CategoryDetail from "./CategoryDetail";

const NOW = new Date(2025, 2, 15, 12, 0);

function makeExpense(overrides: Partial<Expense> = {}): Expense {
  return {
    _id: "exp1" as Id<"expenses">,
    _creationTime: 0,
    userId: "user1" as Id<"users">,
    name: "Rent",
    amount: 1000,
    category: "Housing",
    date: "2025-01-10T10:00",
    ...overrides,
  };
}

const expenses = [
  makeExpense({ paidAt: "2025-01-10T10:00" }),
  makeExpense({ date: "2025-02-10T10:00" }),
  makeExpense({ name: "Condo fee", amount: 300, date: "2025-02-10T10:00" }),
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

function renderDetail(
  props: Partial<React.ComponentProps<typeof CategoryDetail>> = {},
) {
  const onClose = vi.fn();
  const onSelectMonth = vi.fn();
  render(
    <ChakraProvider value={defaultSystem}>
      <CategoryDetail
        category="Housing"
        year={2025}
        expenses={expenses}
        selectedMonthIndex={1}
        onSelectMonth={onSelectMonth}
        onClose={onClose}
        now={NOW}
        {...props}
      />
    </ChakraProvider>,
  );
  return { onClose, onSelectMonth };
}

describe("CategoryDetail", () => {
  it("shows the title and a skeleton while loading", () => {
    renderDetail({ expenses: undefined });
    expect(screen.getByText("Housing · 2025")).toBeInTheDocument();
    expect(screen.queryByTestId("stacked-chart")).not.toBeInTheDocument();
  });

  it("shows an empty state when the category has no expenses", () => {
    renderDetail({ expenses: [] });
    expect(
      screen.getByText("No expenses in Housing for 2025."),
    ).toBeInTheDocument();
  });

  it("summarizes the category totals", () => {
    renderDetail();
    expect(screen.getByText(/R\$\s2\.300,00/).parentElement).toHaveTextContent(
      /^Total/,
    );
    expect(
      screen
        .getAllByText(/R\$\s1\.300,00/)
        .map((el) => el.parentElement?.textContent?.split(/\s/)[0]),
    ).toEqual(["Left", "Overdue"]);
    expect(screen.getByText("43% paid")).toBeInTheDocument();
  });

  it("updates the totals when bills are selected or removed", async () => {
    const user = userEvent.setup();
    renderDetail();
    const total = () => screen.getByText(/^Total/);

    await user.click(screen.getByRole("button", { name: /Rent/ }));
    await waitFor(() => expect(total()).toHaveTextContent("Total R$ 2.000,00"));
    expect(screen.getByText(/^Left to pay/)).toHaveTextContent("R$ 1.000,00");
    expect(screen.getByText(/^50% paid$/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Clear" }));
    await waitFor(() => expect(total()).toHaveTextContent("Total R$ 0,00"));

    await user.click(screen.getByRole("button", { name: "Select all" }));
    await waitFor(() => expect(total()).toHaveTextContent("Total R$ 2.300,00"));
  });

  it("charts one series per bill name and forwards month selection", () => {
    const { onSelectMonth } = renderDetail();

    expect(chartProps.current?.series.map((s) => s.label)).toEqual([
      "Rent",
      "Condo fee",
    ]);
    expect(chartProps.current?.data[1]).toEqual({ k0: 1000, k1: 300 });
    expect(chartProps.current?.selectedMonthIndex).toBe(1);
    expect(chartProps.current?.showLegend).toBe(false);

    chartProps.current?.onSelectMonth?.(3);
    expect(onSelectMonth).toHaveBeenCalledWith(3);
  });

  it("shows only the clicked bill, then builds a selection", async () => {
    const user = userEvent.setup();
    renderDetail({
      expenses: [
        ...expenses,
        makeExpense({ name: "Water", amount: 50, date: "2025-02-10T10:00" }),
      ],
    });
    const chartLabels = () => chartProps.current?.series.map((s) => s.label);
    const rent = screen.getByRole("button", { name: /Rent/ });
    const condo = screen.getByRole("button", { name: /Condo fee/ });
    const water = screen.getByRole("button", { name: /Water/ });

    await user.click(condo);
    await waitFor(() => expect(chartLabels()).toEqual(["Condo fee"]));
    expect(condo).toHaveAttribute("aria-pressed", "true");
    expect(rent).toHaveAttribute("aria-pressed", "false");
    expect(water).toHaveAttribute("aria-pressed", "false");
    expect(
      screen.getByText("Bills shown in the chart (1/3)"),
    ).toBeInTheDocument();

    await user.click(water);
    await waitFor(() => expect(chartLabels()).toEqual(["Condo fee", "Water"]));

    await user.click(water);
    await waitFor(() => expect(chartLabels()).toEqual(["Condo fee"]));
  });

  it("shows every bill again when clicking the only bill shown", async () => {
    const user = userEvent.setup();
    renderDetail();
    const rent = screen.getByRole("button", { name: /Rent/ });

    await user.click(rent);
    await waitFor(() =>
      expect(chartProps.current?.series.map((s) => s.label)).toEqual(["Rent"]),
    );

    await user.click(rent);
    await waitFor(() =>
      expect(chartProps.current?.series.map((s) => s.label)).toEqual([
        "Rent",
        "Condo fee",
      ]),
    );
    expect(rent).toHaveAttribute("aria-pressed", "true");
  });

  it("clears and selects all bills", () => {
    renderDetail();

    fireEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(
      screen.getByText("Select at least one bill to see the chart."),
    ).toBeInTheDocument();
    expect(screen.queryByTestId("stacked-chart")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Select all" }));
    expect(screen.getByTestId("stacked-chart")).toBeInTheDocument();
  });

  it("renders a card per bill with paid and overdue info", () => {
    renderDetail();
    expect(screen.getAllByText("1 overdue")).toHaveLength(2);
    expect(screen.getByText(/^2 bills/)).toBeInTheDocument();
    expect(screen.getByText(/^1 bill\b/)).toBeInTheDocument();
    expect(screen.getByText(/^Paid R\$\s1\.000,00$/)).toBeInTheDocument();
    expect(screen.getByLabelText("50% paid")).toBeInTheDocument();
  });

  it("filters the bill list when there are many bills", () => {
    const many = Array.from({ length: 10 }, (_, i) =>
      makeExpense({ name: `Bill ${i}` }),
    );
    renderDetail({ expenses: many });

    fireEvent.change(screen.getByRole("textbox", { name: "Filter bills" }), {
      target: { value: "Bill 3" },
    });
    expect(screen.getAllByRole("button", { pressed: true })).toHaveLength(1);
  });

  it("calls onClose from the close button", () => {
    const { onClose } = renderDetail();
    fireEvent.click(
      screen.getByRole("button", { name: "Close category detail" }),
    );
    expect(onClose).toHaveBeenCalled();
  });

  it("projects the category from last year and follows hidden bills", async () => {
    const user = userEvent.setup();
    renderDetail({
      previousYearExpenses: [
        makeExpense({ amount: 500, date: "2024-01-10T10:00" }),
        makeExpense({ amount: 500, date: "2024-02-10T10:00" }),
        makeExpense({ amount: 400, date: "2024-03-10T10:00" }),
        makeExpense({
          name: "Condo fee",
          amount: 200,
          date: "2024-02-10T10:00",
        }),
      ],
    });

    // Jan+Feb this year: 2300; last year: 1200; factor 2300/1200.
    expect(screen.getByText(/Previous year projection/)).toBeInTheDocument();
    expect(chartProps.current?.showProjectionValues).toBe(false);
    await user.click(
      screen.getByRole("checkbox", {
        name: "Show previous year projection values",
      }),
    );
    expect(chartProps.current?.showProjectionValues).toBe(true);
    expect(chartProps.current?.showLegend).toBe(true);
    expect(chartProps.current?.projection?.[2]).toBeCloseTo(
      400 * (2300 / 1200),
    );

    await user.click(screen.getByRole("button", { name: /Condo fee/ }));
    await waitFor(() =>
      expect(chartProps.current?.series.map((s) => s.label)).toEqual([
        "Condo fee",
      ]),
    );
    // Visible completed months: Condo fee Feb 300; last year Feb 200.
    // March last year was Rent, so the isolated Condo projection is 0.
    expect(chartProps.current?.projection?.[1]).toBeCloseTo(200 * (300 / 200));
    expect(chartProps.current?.projection?.[2]).toBe(0);
  });
});
