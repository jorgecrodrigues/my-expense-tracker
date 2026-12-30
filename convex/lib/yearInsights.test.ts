import { describe, expect, it } from "vitest";
import {
  buildInsightsPrompt,
  buildYearInsights,
  insightsFingerprint,
  isCardBill,
  localDay,
  type InsightsBill,
  type InsightsStatement,
} from "./yearInsights";

const month = (m: number) => `2026-${String(m).padStart(2, "0")}`;

const bill = (m: number, overrides: Partial<InsightsBill> = {}): InsightsBill => ({
  name: "Rent",
  amount: 1000,
  category: "Home",
  date: `${month(m)}-05T12:00`,
  ...overrides,
});

const statement = (
  m: number,
  overrides: Partial<InsightsStatement> = {},
): InsightsStatement => ({
  issuer: "nubank",
  referenceMonth: month(m),
  transactions: [
    { description: "Netflix", amountCents: 5000, category: "subscriptions", type: "purchase" },
    { description: "Market", amountCents: 10000 * m, category: "groceries", type: "purchase" },
    {
      description: "TV",
      amountCents: 20000,
      category: "shopping",
      type: "purchase",
      installmentCurrent: m,
      installmentTotal: 10,
    },
    { description: "Payment", amountCents: -99999, category: "other", type: "payment" },
  ],
  ...overrides,
});

describe("localDay", () => {
  it("keeps local dates and shifts zoned ones", () => {
    expect(localDay("2026-03-01T00:00", -180)).toBe("2026-03-01");
    expect(localDay("2026-03-01T01:00:00.000Z", -180)).toBe("2026-02-28");
    expect(localDay("", 0)).toBeNull();
  });
});

describe("isCardBill", () => {
  const statements = [statement(1, { totalAmountCents: 35000 })];
  const base = { name: "Other", category: "Misc", amountCents: 1234, monthIndex: 0 };

  it("matches card names and statement totals", () => {
    expect(isCardBill({ ...base, name: "Cartão Nubank" }, statements)).toBe(true);
    expect(isCardBill({ ...base, amountCents: 35000 }, statements)).toBe(true);
  });

  it("ignores unrelated bills and months without statements", () => {
    expect(isCardBill({ ...base, name: "Internet" }, statements)).toBe(false);
    expect(isCardBill({ ...base, name: "Inter" }, statements)).toBe(false);
    expect(isCardBill({ ...base, name: "Nubank", monthIndex: 5 }, statements)).toBe(false);
  });
});

describe("buildYearInsights", () => {
  it("handles an empty year", () => {
    const insights = buildYearInsights(2026, [], []);
    expect(insights.totalCents).toBe(0);
    expect(insights.activeMonths).toBe(0);
    expect(insights.peakMonth).toBeNull();
    expect(insights.months).toHaveLength(12);
  });

  it("combines bills and card spending", () => {
    const insights = buildYearInsights(
      2026,
      [bill(1), bill(2, { amount: 1200 }), bill(3, { amount: 1200 }), bill(1, { date: "2025-12-01" })],
      [statement(1), statement(2), statement(3)],
    );
    expect(insights.billsCents).toBe(340000);
    expect(insights.cardCents).toBe(135000);
    expect(insights.totalCents).toBe(475000);
    expect(insights.peakMonth).toBe("2026-03");
    expect(insights.lowestMonth).toBe("2026-01");
    expect(insights.billCategories[0]).toMatchObject({
      category: "Home",
      firstHalfAverageCents: 100000,
      secondHalfAverageCents: 120000,
    });
    expect(insights.recurring.map((r) => r.name)).toEqual(["Rent", "Netflix"]);
    expect(insights.recurring[0]).toMatchObject({ firstCents: 100000, lastCents: 120000 });
    expect(insights.futureInstallmentsCents).toBe(140000);
  });

  it("leaves card payments out unless asked", () => {
    const bills = [bill(1, { name: "Nubank", amount: 350 })];
    const excluded = buildYearInsights(2026, bills, [statement(1)]);
    expect(excluded.billsCents).toBe(0);
    expect(excluded.cardBillsCents).toBe(35000);
    const included = buildYearInsights(2026, bills, [statement(1)], { includeCardBills: true });
    expect(included.billsCents).toBe(35000);
  });

  it("reports payments and missing statements", () => {
    const insights = buildYearInsights(
      2026,
      [
        bill(1, { paidAt: "2026-01-05T18:00" }),
        bill(2, { paidAt: "2026-02-07T10:00" }),
        bill(3),
      ],
      [statement(1), statement(3)],
    );
    expect(insights).toMatchObject({ paidCount: 2, paidLateCount: 1, unpaidCount: 1 });
    expect(insights.missingStatements).toEqual([{ issuer: "nubank", months: ["2026-02"] }]);
  });
});

describe("cardComparison", () => {
  const nubank = (m: number, amount: number, date?: string) =>
    bill(m, { name: "Nubank", category: "Card", amount, ...(date && { date }) });
  const due = (m: number, totalAmountCents: number, dueDate = `${month(m)}-10`) =>
    statement(m, { totalAmountCents, dueDate });

  it("puts statements and the bills that pay them side by side", () => {
    const { cardComparison } = buildYearInsights(
      2026,
      [bill(1), nubank(1, 300), nubank(2, 80)],
      [due(1, 35000), due(3, 9000)],
    );
    expect(cardComparison).toHaveLength(12);
    expect(cardComparison[0]).toEqual({
      month: "2026-01",
      statementsCents: 35000,
      billsCents: 30000,
      statements: [{ issuer: "nubank", amountCents: 35000 }],
      bills: [{ name: "Nubank", amountCents: 30000 }],
    });
    expect(cardComparison[1]).toMatchObject({ statementsCents: 0, billsCents: 8000 });
    expect(cardComparison[2]).toMatchObject({ statementsCents: 9000, billsCents: 0 });
  });

  it("moves a bill to the neighboring month of the statement it pays", () => {
    const { cardComparison } = buildYearInsights(
      2026,
      [nubank(1, 350), nubank(2, 420)],
      [due(2, 35000), due(3, 42000)],
    );
    expect(cardComparison.map((m) => m.billsCents).slice(0, 4)).toEqual([0, 35000, 42000, 0]);
  });

  it("uses the due date across years", () => {
    const { cardComparison } = buildYearInsights(
      2026,
      [nubank(1, 100)],
      [due(12, 7000, "2027-01-05")],
      { previousStatements: [statement(1, { referenceMonth: "2025-12", dueDate: "2026-01-05", totalAmountCents: 12000 })] },
    );
    expect(cardComparison[0]).toMatchObject({ statementsCents: 12000, billsCents: 10000 });
    expect(cardComparison[11].statementsCents).toBe(0);
  });
});

describe("buildInsightsPrompt", () => {
  it("asks for a Portuguese analysis and changes with the data", () => {
    const a = buildYearInsights(2026, [bill(1)], [statement(1)]);
    const b = buildYearInsights(2026, [bill(1, { amount: 900 })], [statement(1)]);
    expect(buildInsightsPrompt(a)).toContain("português do Brasil");
    expect(insightsFingerprint(a)).toBe(insightsFingerprint(a));
    expect(insightsFingerprint(a)).not.toBe(insightsFingerprint(b));
  });
});
