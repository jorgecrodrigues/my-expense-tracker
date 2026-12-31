import { getFunctionName, type FunctionReference } from "convex/server";

export function getQueryFunctionName(query: unknown): string {
  if (typeof query === "string") return query;
  try {
    return getFunctionName(query as FunctionReference<"query">);
  } catch {
    return "unknown";
  }
}
