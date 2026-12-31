import React from "react";
import { useQuery } from "convex/react";
import type {
  FunctionArgs,
  FunctionReference,
  FunctionReturnType,
} from "convex/server";
import { useOptionalOfflineState } from "@/shared/offline/OfflineProvider";
import { getQueryFunctionName } from "@/shared/offline/queryName";
import {
  readQueryCache,
  writeQueryCache,
} from "@/shared/offline/queryCache";
import { getOfflineUserId } from "@/shared/offline/session";

export default function useCachedQuery<Query extends FunctionReference<"query">>(
  query: Query,
  args: FunctionArgs<Query> | "skip" = {} as FunctionArgs<Query>,
): FunctionReturnType<Query> | undefined {
  const live = useQuery(query, args as FunctionArgs<Query> | "skip");
  const offline = useOptionalOfflineState();
  const userId = offline?.userId ?? getOfflineUserId();
  const skip = args === "skip";
  const functionName = skip ? null : getQueryFunctionName(query);
  const argsKey = skip ? "skip" : JSON.stringify(args);
  const reportCachedSnapshot = offline?.reportCachedSnapshot;
  const reportLiveData = offline?.reportLiveData;
  const [cached, setCached] = React.useState<
    FunctionReturnType<Query> | undefined
  >(undefined);

  React.useEffect(() => {
    if (skip || !userId || !functionName) {
      setCached(undefined);
      return;
    }

    let cancelled = false;

    if (live !== undefined) {
      setCached(undefined);
      reportLiveData?.();
      void writeQueryCache(userId, functionName, args, live);
      return () => {
        cancelled = true;
      };
    }

    void readQueryCache<FunctionReturnType<Query>>(
      userId,
      functionName,
      args,
    ).then((entry) => {
      if (cancelled || !entry) return;
      setCached(entry.data);
      reportCachedSnapshot?.(entry.savedAt);
    });

    return () => {
      cancelled = true;
    };
  }, [
    args,
    argsKey,
    functionName,
    live,
    reportCachedSnapshot,
    reportLiveData,
    skip,
    userId,
  ]);

  if (skip) return undefined;
  if (live !== undefined) return live;
  return cached;
}
