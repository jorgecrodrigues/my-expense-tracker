// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { ChakraProvider, defaultSystem } from "@chakra-ui/react";

const { state, useQueryMock, requestAnalysis, toasterCreate } = vi.hoisted(() => ({
  state: {
    data: undefined as unknown,
    previous: undefined as unknown,
    previousYear: 2025,
  },
  useQueryMock: vi.fn(),
  requestAnalysis: vi.fn(),
  toasterCreate: vi.fn(),
}));

vi.mock("../../../../convex/_generated/api", () => ({
  api: {
    insights: { getYearInsights: "getYearInsights", requestAnalysis: "requestAnalysis" },
  },
}));

vi.mock("convex/react", () => ({
  useQuery: (fn: string, args: { year: number }) => {
    useQueryMock(fn, args);
    return args.year === state.previousYear ? state.previous : state.data;
  },
  useMutation: () => requestAnalysis,
}));

vi.mock("@/components/ui/toaster", () => ({ toaster: { create: toasterCreate } }));

vi.mock("@tabler/icons-react", () => ({
  IconAlertTriangle: () => <span />,
  IconChartBar: () => <span />,
  IconInfoCircle: () => <span />,
  IconRepeat: () => <span />,
  IconTrendingDown: () => <span />,
  IconTrendingUp: () => <span />,
  IconCalendarDue: () => <span />,
  IconChartLine: () => <span />,
  IconChartPie: () => <span />,
  IconCreditCard: () => <span />,
  IconPercentage: () => <span />,
  IconReceipt: () => <span />,
  IconWallet: () => <span />,
  IconWorld: () => <span />,
  IconRefresh: () => <span aria-hidden />,
  IconSparkles: () => <span aria-hidden />,
}));

vi.mock("@/shared/components/CustomYearPicker", () => ({
  default: ({
    onPreviousYear,
    onNextYear,
    onValueChange,
  }: {
    onPreviousYear?: () => void;
    onNextYear?: () => void;
    onValueChange?: (details: { value: { year: number }[] }) => void;
  }) => (
    <div>
      <button onClick={onPreviousYear}>Previous year</button>
      <button onClick={onNextYear}>Next year</button>
      <button onClick={() => onValueChange?.({ value: [{ year: 2024 }] })}>Pick 2024</button>
    </div>
  ),
}));

vi.mock("@/features/Dashboard/components/MonthlyStackedBarChart", () => ({
  default: ({
    data,
    onSelectMonth,
  }: {
    data: unknown[];
    onSelectMonth: (index: number) => void;
  }) => <button onClick={() => onSelectMonth(0)}>Chart {data.length}</button>,
}));

vi.mock("@/features/Insights/components/CardDifferenceChart", () => ({
  default: () => <div>Difference chart</div>,
}));

vi.mock("@/features/CreditCard/components/InstallmentsTable", () => ({
  default: () => <div>Installments table</div>,
}));

import InsightsPage from "./InsightsPage";
import { buildYearInsights } from "../../../../convex/lib/yearInsights";

function makeInsights(includeCardBills = false) {
  const bills = [1, 2, 3].flatMap((m) => [
    {
      name: "Rent",
      amount: 1000 + m * 100,
      category: "Home",
      date: `2026-0${m}-05T12:00`,
      paidAt: m === 1 ? "2026-01-08T12:00" : undefined,
    },
    { name: "Nubank", amount: 500, category: "Card", date: `2026-0${m}-10T12:00` },
  ]);
  const statements = [1, 3].map((m) => ({
    issuer: "nubank" as const,
    referenceMonth: `2026-0${m}`,
    transactions: [
      {
        description: "TV",
        amountCents: 20000,
        category: "shopping",
        type: "purchase" as const,
        installmentCurrent: m,
        installmentTotal: 10,
      },
      { description: "Fee", amountCents: 500, category: "fees", type: "fee" as const },
    ],
  }));
  return buildYearInsights(2026, bills, statements, { includeCardBills });
}

function renderPage() {
  return render(
    <ChakraProvider value={defaultSystem}>
      <InsightsPage />
    </ChakraProvider>,
  );
}

const search = () => new URLSearchParams(window.location.search);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 11, 29));
  window.history.pushState({}, "", "/insights");
  state.data = { insights: makeInsights(), analysis: null };
  state.previous = undefined;
  requestAnalysis.mockResolvedValue(null);
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.useRealTimers();
});

describe("InsightsPage", () => {
  it("shows a loading state", () => {
    state.data = undefined;
    renderPage();
    expect(screen.getByLabelText("Loading insights")).toBeInTheDocument();
  });

  it("shows an empty state when the year has no data", () => {
    state.data = { insights: buildYearInsights(2026, [], []), analysis: null };
    renderPage();
    expect(screen.getByText("No bills or processed statements in 2026.")).toBeInTheDocument();
  });

  it("renders the yearly sections and data warnings", () => {
    renderPage();
    expect(screen.getByRole("heading", { name: "Insights" })).toBeInTheDocument();
    expect(screen.getByText("Chart 12")).toBeInTheDocument();
    expect(screen.getByText("Some statements are missing.")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Bill categories" })).toBeInTheDocument();
    expect(screen.getByText("Rent")).toBeInTheDocument();
    expect(screen.getByRole("list", { name: "Highlights" })).toHaveTextContent(
      "went to card fees and interest",
    );
    expect(screen.getByText("Installments table")).toBeInTheDocument();
  });

  it("offers the previous year when there is no data", () => {
    state.data = { insights: buildYearInsights(2026, [], []), analysis: null };
    renderPage();
    fireEvent.click(screen.getByRole("button", { name: "See 2025" }));
    expect(search().get("year")).toBe("2025");
  });

  it("shows the selected month and links to it", () => {
    renderPage();
    const chart = screen.getByRole("button", { name: "Chart 12" });
    fireEvent.click(chart);
    expect(screen.getByRole("status")).toHaveTextContent("Jan 2026");
    fireEvent.click(chart);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    fireEvent.click(chart);
    fireEvent.click(screen.getByRole("button", { name: "See card" }));
    expect(window.location.pathname + window.location.search).toBe(
      "/credit-card?year=2026&month=1",
    );
  });

  it("compares the total with the same months of the previous year", () => {
    const rent = (year: number, amount: number) => ({
      name: "Rent",
      amount,
      category: "Home",
      date: `${year}-01-05T12:00`,
    });
    state.data = {
      insights: buildYearInsights(2026, [rent(2026, 1100)], []),
      analysis: null,
    };
    state.previous = {
      insights: buildYearInsights(2025, [rent(2025, 1000)], []),
      analysis: null,
    };
    renderPage();
    expect(screen.getByText(/vs the same month of 2025/)).toBeInTheDocument();
    expect(screen.getByText("+10%")).toBeInTheDocument();
  });

  it("compares statements with the bills that pay them", () => {
    renderPage();
    const panel = within(screen.getByRole("region", { name: "Statements vs bills" }));
    // Statements of 205 against bills of 500 in January and March.
    expect(panel.getByText(/0 of 2 months match/)).toBeInTheDocument();
    expect(panel.getByText("No statement")).toBeInTheDocument();
    fireEvent.click(panel.getByRole("button", { name: "Jan" }));
    expect(panel.getByRole("status")).toHaveTextContent("Bills are R$ 295,00 higher");
    expect(panel.getByRole("button", { name: "See bills" })).toBeInTheDocument();
  });

  it("hides the comparison without statements", () => {
    state.data = {
      insights: buildYearInsights(
        2026,
        [{ name: "Nubank", amount: 10, category: "Card", date: "2026-01-05T12:00" }],
        [],
      ),
      analysis: null,
    };
    renderPage();
    expect(
      screen.queryByRole("region", { name: "Statements vs bills" }),
    ).not.toBeInTheDocument();
  });

  it("expands long lists", () => {
    const bills = Array.from({ length: 8 }, (_, i) => ({
      name: `Bill ${i}`,
      amount: 100 - i,
      category: `Category ${i}`,
      date: "2026-01-05T12:00",
    }));
    state.data = { insights: buildYearInsights(2026, bills, []), analysis: null };
    renderPage();
    expect(screen.queryByText("Category 7")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Show all 8 bill categories" }));
    expect(screen.getByText("Category 7")).toBeInTheDocument();
  });

  it("toggles card payment bills", () => {
    renderPage();
    fireEvent.click(screen.getByRole("button", { name: "Include" }));
    expect(search().get("cardBills")).toBe("include");
    expect(useQueryMock).toHaveBeenLastCalledWith(
      "getYearInsights",
      expect.objectContaining({ includeCardBills: true }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Leave out" }));
    expect(search().get("cardBills")).toBeNull();
  });

  it("changes the year", () => {
    renderPage();
    fireEvent.click(screen.getByRole("button", { name: "Previous year" }));
    expect(search().get("year")).toBe("2025");
    fireEvent.click(screen.getByRole("button", { name: "Next year" }));
    expect(search().get("year")).toBe("2026");
    fireEvent.click(screen.getByRole("button", { name: "Pick 2024" }));
    expect(search().get("year")).toBe("2024");
    fireEvent.click(screen.getByRole("button", { name: "Go to 2026" }));
    expect(search().get("year")).toBe("2026");
  });

  it("requests an AI analysis", async () => {
    renderPage();
    fireEvent.click(screen.getByRole("button", { name: "Analyze with AI" }));
    await waitFor(() =>
      expect(requestAnalysis).toHaveBeenCalledWith(
        expect.objectContaining({ year: 2026, includeCardBills: false }),
      ),
    );
  });

  it("reports a failure to start the analysis", async () => {
    requestAnalysis.mockRejectedValue(new Error("nope"));
    renderPage();
    fireEvent.click(screen.getByRole("button", { name: "Analyze with AI" }));
    await waitFor(() =>
      expect(toasterCreate).toHaveBeenCalledWith(expect.objectContaining({ type: "error" })),
    );
  });

  it("shows a saved analysis and warns when it is stale", () => {
    state.data = {
      insights: makeInsights(),
      analysis: {
        status: "completed",
        content: "## Visão geral\n- Tudo certo\n## Sugestões\n- Poupar",
        generatedAt: Date.now(),
        requestedAt: Date.now(),
        isStale: true,
      },
    };
    renderPage();
    expect(screen.getByText("Visão geral")).toBeInTheDocument();
    expect(screen.queryByText("Sugestões")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Read the full analysis" }));
    expect(screen.getByText("Sugestões")).toBeInTheDocument();
    expect(screen.getByText(/Your data changed/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Generate again" })).toBeInTheDocument();
  });

  it("shows progress and failures", () => {
    const analysis = { status: "processing", requestedAt: Date.now(), isStale: false };
    state.data = { insights: makeInsights(), analysis };
    renderPage();
    expect(screen.getByRole("status")).toHaveTextContent("Gemini is reviewing");
    cleanup();

    state.data = {
      insights: makeInsights(),
      analysis: { ...analysis, requestedAt: Date.now() - 10 * 60_000 },
    };
    renderPage();
    expect(screen.getByText(/took too long/)).toBeInTheDocument();
    cleanup();

    state.data = {
      insights: makeInsights(),
      analysis: { ...analysis, status: "failed", errorMessage: "Broken" },
    };
    renderPage();
    expect(screen.getByText("Broken")).toBeInTheDocument();
  });
});
