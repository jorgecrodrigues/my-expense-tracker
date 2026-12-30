import { percentChange } from "@/features/Dashboard/utils/dashboardMetrics";
import {
  categoryLabel,
  formatCents,
  formatReferenceMonth,
  TOTAL_MISMATCH_TOLERANCE_CENTS,
} from "@/features/CreditCard/utils/creditCard";
import type {
  CardComparisonMonth,
  CategoryTrend,
  InsightsMonth,
  YearInsights,
} from "../../../../convex/lib/yearInsights";

const MAX_HIGHLIGHTS = 5;
/** With fewer months, each half of the year is too short to show a trend. */
const MIN_TREND_MONTHS = 4;
const MIN_TREND_PERCENT = 10;
const MIN_PRICE_PERCENT = 5;
const MIN_PEAK_PERCENT = 10;

export interface Highlight {
  id:
    | "charges"
    | "rising"
    | "price"
    | "peak"
    | "unpaid"
    | "falling"
    | "installments";
  tone: "bad" | "good" | "neutral";
  title: string;
  detail: string;
}

const change = (current: number, previous: number) =>
  previous > 0 ? (percentChange(current, previous) ?? 0) : 0;

type Trend = CategoryTrend & { source: string; difference: number };

function categoryChanges(insights: YearInsights): Trend[] {
  const withSource = (
    categories: CategoryTrend[],
    source: string,
    hasData: (month: InsightsMonth) => boolean,
  ) =>
    insights.months.filter(hasData).length < MIN_TREND_MONTHS
      ? []
      : categories.map((item) => ({
          ...item,
          source,
          difference: item.secondHalfAverageCents - item.firstHalfAverageCents,
        }));

  return [
    ...withSource(insights.billCategories, "bills", (m) => m.billCount > 0),
    ...withSource(insights.cardCategories, "card", (m) => m.statementCount > 0),
  ].filter(
    (item) =>
      Math.abs(change(item.secondHalfAverageCents, item.firstHalfAverageCents)) >=
      MIN_TREND_PERCENT,
  );
}

const describeTrend = (item: Trend) =>
  `${formatCents(item.firstHalfAverageCents)} to ${formatCents(item.secondHalfAverageCents)} a month on average, from the first to the second half of the year.`;

/** The facts of the year worth reading first, most useful ones on top. */
export function buildHighlights(insights: YearInsights): Highlight[] {
  const highlights: Highlight[] = [];

  const charges = insights.feesCents + insights.interestCents;
  if (charges > 0) {
    highlights.push({
      id: "charges",
      tone: "bad",
      title: `${formatCents(charges)} went to card fees and interest`,
      detail: `Fees ${formatCents(insights.feesCents)}, interest and penalties ${formatCents(insights.interestCents)}.`,
    });
  }

  const trends = categoryChanges(insights).sort(
    (a, b) => b.difference - a.difference,
  );
  const rising = trends[0];
  if (rising && rising.difference > 0) {
    highlights.push({
      id: "rising",
      tone: "bad",
      title: `${categoryLabel(rising.category)} (${rising.source}) grew the most`,
      detail: describeTrend(rising),
    });
  }

  const pricier = insights.recurring
    .filter((item) => change(item.lastCents, item.firstCents) >= MIN_PRICE_PERCENT)
    .sort((a, b) => b.lastCents - b.firstCents - (a.lastCents - a.firstCents));
  if (pricier.length > 0) {
    const [top] = pricier;
    highlights.push({
      id: "price",
      tone: "bad",
      title:
        pricier.length === 1
          ? `${top.name} got more expensive`
          : `${pricier.length} recurring charges got more expensive`,
      detail: `${pricier.length === 1 ? "It" : top.name} went from ${formatCents(top.firstCents)} to ${formatCents(top.lastCents)}.`,
    });
  }

  const peak = insights.months.find((m) => m.month === insights.peakMonth);
  const abovePeak = peak ? change(peak.totalCents, insights.monthlyAverageCents) : 0;
  if (peak && insights.activeMonths > 1 && abovePeak >= MIN_PEAK_PERCENT) {
    highlights.push({
      id: "peak",
      tone: "neutral",
      title: `${formatReferenceMonth(peak.month)} was the most expensive month`,
      detail: `${formatCents(peak.totalCents)}, ${abovePeak.toFixed(0)}% above the monthly average.`,
    });
  }

  if (insights.unpaidCount > 0) {
    highlights.push({
      id: "unpaid",
      tone: "neutral",
      title: `${insights.unpaidCount} ${insights.unpaidCount === 1 ? "bill is" : "bills are"} not marked as paid`,
      detail: `They add up to ${formatCents(insights.unpaidCents)}.`,
    });
  }

  const falling = trends[trends.length - 1];
  if (falling && falling.difference < 0) {
    highlights.push({
      id: "falling",
      tone: "good",
      title: `${categoryLabel(falling.category)} (${falling.source}) dropped the most`,
      detail: describeTrend(falling),
    });
  }

  if (insights.futureInstallmentsCents > 0) {
    highlights.push({
      id: "installments",
      tone: "neutral",
      title: `${formatCents(insights.futureInstallmentsCents)} in installments still to pay`,
      detail: "Based on the latest statement of each card.",
    });
  }

  return highlights.slice(0, MAX_HIGHLIGHTS);
}

export interface YearComparison {
  months: number;
  currentCents: number;
  previousCents: number;
}

/**
 * Compares two years using only the months that have the same kind of data in
 * both, so a statement missing from one year does not look like a saving.
 *
 * @param before - "YYYY-MM"; this month and later ones are still in progress.
 */
export function compareYears(
  current: YearInsights,
  previous: YearInsights | undefined,
  before: string,
): YearComparison | null {
  if (
    !previous ||
    previous.year !== current.year - 1 ||
    previous.includeCardBills !== current.includeCardBills
  ) {
    return null;
  }
  const result = { months: 0, currentCents: 0, previousCents: 0 };
  current.months.forEach((month, index) => {
    const other = previous.months[index];
    const hasBills = month.billCount > 0;
    const hasCard = month.statementCount > 0;
    if (month.month >= before || (!hasBills && !hasCard)) return;
    if (hasBills !== other.billCount > 0) return;
    // Two cards in one year and one in the other is not a fair comparison.
    if (month.statementCount !== other.statementCount) return;
    result.months += 1;
    result.currentCents += month.totalCents;
    result.previousCents += other.totalCents;
  });
  return result.months > 0 && result.previousCents > 0 ? result : null;
}

const shortMonth = (month: string) =>
  new Date(2000, Number(month.slice(5, 7)) - 1, 1).toLocaleString("en-US", {
    month: "short",
  });

/** Joins sorted "YYYY-MM" months of one year, e.g. "Feb–Apr, Jun". */
export function formatMonthRanges(months: string[]): string {
  const ranges: string[][] = [];
  for (const month of months) {
    const range = ranges[ranges.length - 1];
    const last = range?.[range.length - 1];
    if (last && Number(month.slice(5, 7)) === Number(last.slice(5, 7)) + 1) {
      range.push(month);
    } else {
      ranges.push([month]);
    }
  }
  return ranges
    .map((range) =>
      range.length === 1
        ? shortMonth(range[0])
        : `${shortMonth(range[0])}–${shortMonth(range[range.length - 1])}`,
    )
    .join(", ");
}

/** Splits the Markdown analysis at its headings. */
export function splitSections(markdown: string): string[] {
  return markdown
    .split(/^(?=#{1,6}\s)/m)
    .map((section) => section.trim())
    .filter(Boolean);
}

export type CardDifferenceStatus =
  | "empty"
  | "noBill"
  | "noStatement"
  | "match"
  | "statementsHigher"
  | "billsHigher";

export interface CardDifference extends CardComparisonMonth {
  status: CardDifferenceStatus;
  /** Statements minus bills; 0 when one of them is missing. */
  differenceCents: number;
}

export function getCardDifference(month: CardComparisonMonth): CardDifference {
  const hasStatement = month.statements.length > 0;
  const hasBill = month.bills.length > 0;
  if (!hasStatement || !hasBill) {
    const status = hasStatement ? "noBill" : hasBill ? "noStatement" : "empty";
    return { ...month, status, differenceCents: 0 };
  }
  const differenceCents = month.statementsCents - month.billsCents;
  if (Math.abs(differenceCents) <= TOTAL_MISMATCH_TOLERANCE_CENTS) {
    return { ...month, status: "match", differenceCents };
  }
  return {
    ...month,
    status: differenceCents > 0 ? "statementsHigher" : "billsHigher",
    differenceCents,
  };
}

/** Totals of the months that have both a statement and a bill. */
export function summarizeCardDifferences(months: CardDifference[]) {
  const compared = months.filter(
    (m) => m.statements.length > 0 && m.bills.length > 0,
  );
  const total = (pick: (m: CardDifference) => number) =>
    compared.reduce((sum, m) => sum + pick(m), 0);
  return {
    compared: compared.length,
    matching: compared.filter((m) => m.status === "match").length,
    statementsCents: total((m) => m.statementsCents),
    billsCents: total((m) => m.billsCents),
    differenceCents: total((m) => m.differenceCents),
  };
}
