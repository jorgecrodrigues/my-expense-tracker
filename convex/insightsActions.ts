"use node";

import { GoogleGenAI } from "@google/genai";
import { v } from "convex/values";
import { internalAction } from "./_generated/server";
import { internal } from "./_generated/api";

const GEMINI_MODEL = "gemini-3.8-flash";

/** Writes the yearly analysis with Gemini and stores the result. */
export const generateAnalysis = internalAction({
  args: {
    analysisId: v.id("yearAnalyses"),
    requestedAt: v.number(),
    includeCardBills: v.boolean(),
    offsetMinutes: v.number(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const { analysisId, requestedAt } = args;
    try {
      const input = await ctx.runQuery(internal.insights.getAnalysisPrompt, args);
      if (!input) return null;

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        throw new Error("GEMINI_API_KEY is not configured on the Convex deployment");
      }
      const interaction = await new GoogleGenAI({ apiKey }).interactions.create({
        model: GEMINI_MODEL,
        input: input.prompt,
        store: false,
      });
      const content = interaction.output_text?.trim();
      if (!content) throw new Error("The AI returned an empty response");

      await ctx.runMutation(internal.insights.finishAnalysis, {
        analysisId,
        requestedAt,
        result: { content, fingerprint: input.fingerprint },
      });
    } catch (error) {
      console.error("Yearly analysis failed", {
        analysisId,
        error: error instanceof Error ? error.message : "Unexpected error",
      });
      await ctx.runMutation(internal.insights.finishAnalysis, {
        analysisId,
        requestedAt,
        result: { errorMessage: "Could not generate the analysis. Please try again." },
      });
    }
    return null;
  },
});
