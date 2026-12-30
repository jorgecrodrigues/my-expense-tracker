import { describe, expect, it } from "vitest";
import {
  buildYearInsights,
  type InsightsBill,
  type InsightsStatement,
} from "../../../../convex/lib/yearInsights";
import {
  buildHighlights,
  compareYears,
  formatMonthRanges,
  getCardDifference,
  splitSections,
  summarizeCardDifferences,
} from "./insights";

const bill = (
  year: number,
  month: number,
  amount: number,
  extra: Partial<InsightsBill> = {},
): InsightsBill => {
  const date = `${year}-${String(month).padStart(2, "0")}-05T12:00`;
  return { name: "Rent", category: "Home", amount, date, paidAt: date, ...extra };
};

const statement = (
  year: number,
  month: number,
  lines: InsightsStatement["transactions"] = [
    { description: "TV", amountCents: 10000, category: "shopping", type: "purchase" },
  ],
): InsightsStatement => ({
  issuer: "nubank",
  referenceMonth: `${year}-${String(month).padStart(2, "0")}`,
  transactions: lines,
});

const ids = (...args: Parameters<typeof buildYearInsights>) =>
  buildHighlights(buildYearInsights(...args)).map((item) => item.id);

describe("buildHighlights", () => {
  it("returns nothing for an empty or steady year", () => {
    expect(ids(2026, [], [])).toEqual([]);
    expect(ids(2026, [1, 2, 3, 4].map((m) => bill(2026, m, 100)), [])).toEqual([]);
  });

  it("reports the category and the recurring charge that grew", () => {
    const insights = buildYearInsights(
      2026,
      [100, 100, 150, 150].map((amount, i) => bill(2026, i + 1, amount)),
      [],
    );
    const highlights = buildHighlights(insights);
    expect(highlights.map((item) => item.id)).toEqual(["rising", "price", "peak"]);
    expect(highlights[0].title).toBe("Home (bills) grew the most");
    expect(highlights[1].title).toBe("Rent got more expensive");
  });

  it("reports a category that dropped", () => {
    const bills = [150, 150, 100, 100].map((amount, i) => bill(2026, i + 1, amount));
    expect(ids(2026, bills, [])).toContain("falling");
    expect(ids(2026, bills, [])).not.toContain("rising");
  });

  it("does not call a trend with only a few months", () => {
    expect(ids(2026, [bill(2026, 1, 100), bill(2026, 2, 300)], [])).not.toContain("rising");
  });

  it("puts fees first and includes unpaid bills and installments", () => {
    const result = ids(
      2026,
      [bill(2026, 1, 50, { paidAt: undefined })],
      [
        statement(2026, 1, [
          { description: "Late fee", amountCents: 900, category: "fees", type: "fee" },
          {
            description: "Phone",
            amountCents: 10000,
            category: "shopping",
            type: "purchase",
            installmentCurrent: 1,
            installmentTotal: 3,
          },
        ]),
      ],
    );
    expect(result).toEqual(["charges", "unpaid", "installments"]);
  });
});

describe("compareYears", () => {
  const previous = buildYearInsights(
    2025,
    [bill(2025, 1, 100), bill(2025, 2, 100), bill(2025, 3, 100)],
    [statement(2025, 2)],
  );

  it("only uses months with the same kind of data in both years", () => {
    const current = buildYearInsights(
      2026,
      [bill(2026, 1, 120), bill(2026, 2, 120), bill(2026, 4, 120)],
      [],
    );
    expect(compareYears(current, previous, "2027-01")).toEqual({
      months: 1,
      currentCents: 12000,
      previousCents: 10000,
    });
  });

  it("leaves out months that are still in progress", () => {
    const current = buildYearInsights(2026, [bill(2026, 1, 120)], []);
    expect(compareYears(current, previous, "2026-01")).toBeNull();
  });

  it("returns null without the year right before", () => {
    const current = buildYearInsights(2026, [bill(2026, 1, 120)], []);
    expect(compareYears(current, undefined, "2027-01")).toBeNull();
    expect(compareYears(current, current, "2027-01")).toBeNull();
  });
});

describe("formatMonthRanges", () => {
  it("groups consecutive months", () => {
    expect(formatMonthRanges([])).toBe("");
    expect(formatMonthRanges(["2026-02", "2026-03", "2026-04", "2026-06"])).toBe(
      "Feb–Apr, Jun",
    );
  });
});

describe("splitSections", () => {
  it("splits at headings and keeps text before the first one", () => {
    expect(splitSections("Intro\n## A\n- one\n\n## B\ntext")).toEqual([
      "Intro",
      "## A\n- one",
      "## B\ntext",
    ]);
    expect(splitSections("  ")).toEqual([]);
  });
});

describe("card differences", () => {
  const month = (statementsCents: number, billsCents: number) =>
    getCardDifference({
      month: "2026-01",
      statementsCents,
      billsCents,
      statements: statementsCents ? [{ issuer: "nubank", amountCents: statementsCents }] : [],
      bills: billsCents ? [{ name: "Nubank", amountCents: billsCents }] : [],
    });
  const months = [
    month(5000, 4000),
    month(4000, 5500),
    month(5000, 4950),
    month(9000, 0),
    month(0, 9000),
    month(0, 0),
  ];

  it("tells which side is higher or missing", () => {
    expect(months.map((m) => m.status)).toEqual([
      "statementsHigher",
      "billsHigher",
      "match",
      "noBill",
      "noStatement",
      "empty",
    ]);
    expect(months.map((m) => m.differenceCents)).toEqual([1000, -1500, 50, 0, 0, 0]);
  });

  it("only sums months with both sides", () => {
    expect(summarizeCardDifferences(months)).toEqual({
      compared: 3,
      matching: 1,
      statementsCents: 14000,
      billsCents: 14450,
      differenceCents: -450,
    });
  });
});
