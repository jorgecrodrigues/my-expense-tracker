// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { ChakraProvider, defaultSystem } from "@chakra-ui/react";

type ChartProps = {
  data: Record<string, number>[];
  series: Array<{ id: string; label: string; color: string }>;
};

const { chartProps } = vi.hoisted(() => ({
  chartProps: { current: null as ChartProps | null },
}));

vi.mock("@/features/Dashboard/components/MonthlyStackedBarChart", () => ({
  default: (props: ChartProps) => {
    chartProps.current = props;
    return <div data-testid="stacked-chart" />;
  },
}));

import type { YearInsights } from "../../../../convex/lib/yearInsights";
import MonthlySpending from "./MonthlySpending";

const insights: YearInsights = {
  year: 2026,
  includeCardBills: false,
  totalCents: 150000,
  billsCents: 100000,
  cardCents: 50000,
  billCount: 1,
  statementCount: 1,
  transactionCount: 1,
  activeMonths: 1,
  monthlyAverageCents: 150000,
  peakMonth: "2026-01",
  lowestMonth: "2026-01",
  months: [
    {
      month: "2026-01",
      billsCents: 100000,
      cardCents: 50000,
      totalCents: 150000,
      billCount: 1,
      statementCount: 1,
    },
  ],
  billCategories: [],
  cardCategories: [],
  recurring: [],
  topMerchants: [],
  feesCents: 0,
  interestCents: 0,
  iofCents: 0,
  internationalCents: 0,
  refundsCents: 0,
  futureInstallmentsCents: 0,
  installments: [],
  paidCount: 1,
  paidLateCount: 0,
  unpaidCount: 0,
  unpaidCents: 0,
  cardBills: [],
  cardBillsCents: 0,
  missingStatements: [],
};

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

describe("MonthlySpending", () => {
  it("charts bills and credit card in two shades of orange", () => {
    render(
      <ChakraProvider value={defaultSystem}>
        <MonthlySpending insights={insights} />
      </ChakraProvider>,
    );

    expect(screen.getByText("Monthly spending · 2026")).toBeInTheDocument();
    expect(chartProps.current?.series).toEqual([
      { id: "bills", label: "Bills", color: "orange.solid" },
      { id: "card", label: "Credit card", color: "orange.300" },
    ]);
  });
});
