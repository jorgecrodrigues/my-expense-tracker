import React from "react";
import {
  usePaginatedQuery,
  type PaginatedQueryArgs,
  type PaginatedQueryReference,
} from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useOptionalOfflineState } from "@/shared/offline/OfflineProvider";
import { getQueryFunctionName } from "@/shared/offline/queryName";
import {
  readQueryCache,
  writeQueryCache,
} from "@/shared/offline/queryCache";
import { getOfflineUserId } from "@/shared/offline/session";

export default function useCachedPaginatedQuery<
  Query extends PaginatedQueryReference,
>(
  query: Query,
  args: PaginatedQueryArgs<Query> | "skip",
  options: { initialNumItems: number },
) {
  const live = usePaginatedQuery(query, args, options);
  const offline = useOptionalOfflineState();
  const userId = offline?.userId ?? getOfflineUserId();
  const skip = args === "skip";
  const functionName = skip ? null : getQueryFunctionName(query);
  const cacheArgs = skip
    ? "skip"
    : {
        ...(args as Record<string, unknown>),
        initialNumItems: options.initialNumItems,
      };
  const reportCachedSnapshot = offline?.reportCachedSnapshot;
  const reportLiveData = offline?.reportLiveData;
  const [cachedResults, setCachedResults] = React.useState<
    FunctionReturnType<Query>["page"] | undefined
  >(undefined);

  React.useEffect(() => {
    if (skip || !userId || !functionName) {
      setCachedResults(undefined);
      return;
    }

    let cancelled = false;

    if (live.status !== "LoadingFirstPage") {
      setCachedResults(undefined);
      reportLiveData?.();
      void writeQueryCache(userId, functionName, cacheArgs, live.results);
      return () => {
        cancelled = true;
      };
    }

    void readQueryCache<FunctionReturnType<Query>["page"]>(
      userId,
      functionName,
      cacheArgs,
    ).then((entry) => {
      if (cancelled || !entry) return;
      setCachedResults(entry.data);
      reportCachedSnapshot?.(entry.savedAt);
    });

    return () => {
      cancelled = true;
    };
  }, [
    cacheArgs,
    functionName,
    live.results,
    live.status,
    reportCachedSnapshot,
    reportLiveData,
    skip,
    userId,
  ]);

  if (live.status === "LoadingFirstPage" && cachedResults !== undefined) {
    return {
      results: cachedResults,
      status: "Exhausted" as const,
      isLoading: false,
      loadMore: () => undefined,
    };
  }

  return live;
}
