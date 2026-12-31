import React from "react";
import { useOptionalOfflineState } from "@/shared/offline/OfflineProvider";
import {
  queryCacheKey,
  readQueryCache,
  writeQueryCache,
} from "@/shared/offline/queryCache";
import { getOfflineUserId } from "@/shared/offline/session";

/**
 * Saves the live result of a query on this device and returns the saved copy
 * while there is no live one.
 */
export default function useQuerySnapshot<T>(
  /** `null` when the query is skipped. */
  functionName: string | null,
  args: unknown,
  /** `undefined` while loading. */
  live: T | undefined,
): T | undefined {
  const offline = useOptionalOfflineState();
  const reportCachedSnapshot = offline?.reportCachedSnapshot;
  const clearCachedSnapshot = offline?.clearCachedSnapshot;
  const userId = offline?.userId ?? getOfflineUserId();
  const sourceId = React.useId();

  const key =
    userId && functionName ? queryCacheKey(userId, functionName, args) : null;
  // Callers pass a new object on every render. The effects must only run again
  // when its content changes, or each one triggers the next render forever.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const stableArgs = React.useMemo(() => args, [key]);

  const [snapshot, setSnapshot] = React.useState<{ key: string; data: T }>();
  const isLive = live !== undefined;

  React.useEffect(() => {
    if (!userId || !functionName || !key || isLive) return;

    let cancelled = false;
    void readQueryCache<T>(userId, functionName, stableArgs).then((entry) => {
      if (cancelled || !entry) return;
      setSnapshot({ key, data: entry.data });
      reportCachedSnapshot?.(sourceId, entry.savedAt);
    });

    return () => {
      cancelled = true;
      clearCachedSnapshot?.(sourceId);
    };
  }, [
    clearCachedSnapshot,
    functionName,
    isLive,
    key,
    reportCachedSnapshot,
    sourceId,
    stableArgs,
    userId,
  ]);

  React.useEffect(() => {
    if (!userId || !functionName || live === undefined) return;
    void writeQueryCache(userId, functionName, stableArgs, live);
  }, [functionName, live, stableArgs, userId]);

  // A snapshot of other arguments, such as the previous month, doesn't count.
  return !isLive && snapshot?.key === key ? snapshot?.data : undefined;
}
