import { v } from "convex/values";
import {
  internalMutation,
  internalQuery,
  mutation,
  query,
  type QueryCtx,
} from "./_generated/server";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { getYearStatements } from "./creditCardStatements";
import { requireUserId } from "./lib/auth";
import { MIN_REPORT_YEAR } from "./lib/creditCardReport";
import {
  buildInsightsPrompt,
  buildYearInsights,
  insightsFingerprint,
  type YearInsights,
} from "./lib/yearInsights";
import {
  insightsArgs,
  yearAnalysisStatusValidator,
  yearInsightsValidator,
} from "./lib/yearInsightsValidators";

/** A request still processing after this long is treated as abandoned. */
const ANALYSIS_TIMEOUT_MS = 5 * 60_000;
const ANALYSIS_COOLDOWN_MS = 30_000;
const MAX_OFFSET_MINUTES = 14 * 60;

interface InsightsOptions {
  year: number;
  includeCardBills: boolean;
  offsetMinutes: number;
}

async function loadInsights(
  ctx: QueryCtx,
  userId: Id<"users">,
  { year, includeCardBills, offsetMinutes }: InsightsOptions,
): Promise<YearInsights> {
  if (!Number.isFinite(offsetMinutes) || Math.abs(offsetMinutes) > MAX_OFFSET_MINUTES) {
    throw new Error("Invalid time zone offset");
  }
  const statements = await getYearStatements(ctx, userId, year);
  const previousStatements =
    year > MIN_REPORT_YEAR
      ? await getYearStatements(ctx, userId, year - 1, 12)
      : [];
  // Padded by a day because stored dates may be in UTC.
  const bills = await ctx.db
    .query("expenses")
    .withIndex("by_userId_and_date", (q) =>
      q
        .eq("userId", userId)
        .gte("date", `${year - 1}-12-31`)
        .lte("date", `${year + 1}-01-02`),
    )
    .collect();
  return buildYearInsights(year, bills, statements, {
    includeCardBills,
    offsetMinutes,
    previousStatements,
  });
}

async function findAnalysis(ctx: QueryCtx, userId: Id<"users">, year: number) {
  return await ctx.db
    .query("yearAnalyses")
    .withIndex("by_userId_and_year", (q) =>
      q.eq("userId", userId).eq("year", year),
    )
    .first();
}

/**
 * Combines the caller's bills and card statements of a year, along with the
 * AI analysis saved for that year.
 *
 * @param includeCardBills - Whether bills that pay a statement count in the totals.
 * @param offsetMinutes - The caller's offset from UTC, used to place bills in months.
 */
export const getYearInsights = query({
  args: insightsArgs,
  returns: v.object({
    insights: yearInsightsValidator,
    analysis: v.union(
      v.null(),
      v.object({
        status: yearAnalysisStatusValidator,
        content: v.optional(v.string()),
        generatedAt: v.optional(v.number()),
        requestedAt: v.number(),
        errorMessage: v.optional(v.string()),
        isStale: v.boolean(),
      }),
    ),
  }),
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    const insights = await loadInsights(ctx, userId, args);
    const analysis = await findAnalysis(ctx, userId, args.year);
    return {
      insights,
      analysis: analysis
        ? {
            status: analysis.status,
            content: analysis.content,
            generatedAt: analysis.generatedAt,
            requestedAt: analysis.requestedAt,
            errorMessage: analysis.errorMessage,
            isStale:
              analysis.content !== undefined &&
              analysis.fingerprint !== insightsFingerprint(insights),
          }
        : null,
    };
  },
});

/** Schedules an AI analysis of the caller's year. */
export const requestAnalysis = mutation({
  args: insightsArgs,
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    const insights = await loadInsights(ctx, userId, args);
    if (insights.activeMonths === 0) {
      throw new Error("There is no data to analyze for this year");
    }

    const now = Date.now();
    const existing = await findAnalysis(ctx, userId, args.year);
    let analysisId: Id<"yearAnalyses">;
    if (existing) {
      const elapsed = now - existing.requestedAt;
      if (existing.status === "processing" && elapsed < ANALYSIS_TIMEOUT_MS) {
        return null;
      }
      if (existing.status === "completed" && elapsed < ANALYSIS_COOLDOWN_MS) {
        throw new Error("Please wait a moment before generating a new analysis");
      }
      analysisId = existing._id;
      await ctx.db.patch("yearAnalyses", analysisId, {
        status: "processing",
        requestedAt: now,
        errorMessage: undefined,
      });
    } else {
      analysisId = await ctx.db.insert("yearAnalyses", {
        userId,
        year: args.year,
        status: "processing",
        requestedAt: now,
      });
    }

    await ctx.scheduler.runAfter(0, internal.insightsActions.generateAnalysis, {
      analysisId,
      requestedAt: now,
      includeCardBills: args.includeCardBills,
      offsetMinutes: args.offsetMinutes,
    });
    return null;
  },
});

export const getAnalysisPrompt = internalQuery({
  args: {
    analysisId: v.id("yearAnalyses"),
    requestedAt: v.number(),
    includeCardBills: v.boolean(),
    offsetMinutes: v.number(),
  },
  returns: v.union(
    v.null(),
    v.object({ prompt: v.string(), fingerprint: v.string() }),
  ),
  handler: async (ctx, args) => {
    const analysis = await ctx.db.get("yearAnalyses", args.analysisId);
    if (!analysis || analysis.requestedAt !== args.requestedAt) return null;
    const insights = await loadInsights(ctx, analysis.userId, {
      year: analysis.year,
      includeCardBills: args.includeCardBills,
      offsetMinutes: args.offsetMinutes,
    });
    return {
      prompt: buildInsightsPrompt(insights),
      fingerprint: insightsFingerprint(insights),
    };
  },
});

export const finishAnalysis = internalMutation({
  args: {
    analysisId: v.id("yearAnalyses"),
    requestedAt: v.number(),
    result: v.union(
      v.object({ content: v.string(), fingerprint: v.string() }),
      v.object({ errorMessage: v.string() }),
    ),
  },
  returns: v.null(),
  handler: async (ctx, { analysisId, requestedAt, result }) => {
    const analysis = await ctx.db.get("yearAnalyses", analysisId);
    if (!analysis || analysis.requestedAt !== requestedAt) return null;
    if ("errorMessage" in result) {
      await ctx.db.patch("yearAnalyses", analysisId, {
        status: "failed",
        errorMessage: result.errorMessage,
      });
    } else {
      await ctx.db.patch("yearAnalyses", analysisId, {
        status: "completed",
        content: result.content,
        fingerprint: result.fingerprint,
        generatedAt: Date.now(),
      });
    }
    return null;
  },
});
