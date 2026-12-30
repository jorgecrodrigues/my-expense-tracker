import { v } from "convex/values";
import { creditCardIssuerValidator } from "./creditCardValidators";

export const yearAnalysisStatusValidator = v.union(
  v.literal("processing"),
  v.literal("completed"),
  v.literal("failed"),
);

export const yearAnalysisFields = {
  userId: v.id("users"),
  year: v.number(),
  status: yearAnalysisStatusValidator,
  content: v.optional(v.string()),
  fingerprint: v.optional(v.string()),
  generatedAt: v.optional(v.number()),
  requestedAt: v.number(),
  errorMessage: v.optional(v.string()),
};

export const insightsArgs = {
  year: v.number(),
  includeCardBills: v.boolean(),
  offsetMinutes: v.number(),
};

const categoryTrendValidator = v.object({
  category: v.string(),
  totalCents: v.number(),
  count: v.number(),
  firstHalfAverageCents: v.number(),
  secondHalfAverageCents: v.number(),
});

export const yearInsightsValidator = v.object({
  year: v.number(),
  includeCardBills: v.boolean(),
  totalCents: v.number(),
  billsCents: v.number(),
  cardCents: v.number(),
  billCount: v.number(),
  statementCount: v.number(),
  transactionCount: v.number(),
  activeMonths: v.number(),
  monthlyAverageCents: v.number(),
  peakMonth: v.union(v.string(), v.null()),
  lowestMonth: v.union(v.string(), v.null()),
  months: v.array(
    v.object({
      month: v.string(),
      billsCents: v.number(),
      cardCents: v.number(),
      totalCents: v.number(),
      billCount: v.number(),
      statementCount: v.number(),
    }),
  ),
  billCategories: v.array(categoryTrendValidator),
  cardCategories: v.array(categoryTrendValidator),
  recurring: v.array(
    v.object({
      name: v.string(),
      source: v.union(v.literal("bill"), v.literal("card")),
      months: v.number(),
      totalCents: v.number(),
      firstCents: v.number(),
      lastCents: v.number(),
    }),
  ),
  topMerchants: v.array(
    v.object({ merchant: v.string(), totalCents: v.number(), count: v.number() }),
  ),
  feesCents: v.number(),
  interestCents: v.number(),
  iofCents: v.number(),
  internationalCents: v.number(),
  refundsCents: v.number(),
  futureInstallmentsCents: v.number(),
  installments: v.array(
    v.object({
      description: v.string(),
      amountCents: v.number(),
      installmentCurrent: v.number(),
      installmentTotal: v.number(),
      remainingCents: v.number(),
    }),
  ),
  paidCount: v.number(),
  paidLateCount: v.number(),
  unpaidCount: v.number(),
  unpaidCents: v.number(),
  cardBills: v.array(
    v.object({ name: v.string(), month: v.string(), amountCents: v.number() }),
  ),
  cardBillsCents: v.number(),
  cardComparison: v.array(
    v.object({
      month: v.string(),
      statementsCents: v.number(),
      billsCents: v.number(),
      statements: v.array(
        v.object({ issuer: creditCardIssuerValidator, amountCents: v.number() }),
      ),
      bills: v.array(v.object({ name: v.string(), amountCents: v.number() })),
    }),
  ),
  missingStatements: v.array(
    v.object({ issuer: creditCardIssuerValidator, months: v.array(v.string()) }),
  ),
});
