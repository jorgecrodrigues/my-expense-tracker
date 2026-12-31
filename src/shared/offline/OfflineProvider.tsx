import React from "react";
import {
  clearAllQueryCache,
  clearQueryCacheForUser,
} from "@/shared/offline/queryCache";
import {
  clearOfflineUserId,
  getOfflineUserId,
  setOfflineUserId,
} from "@/shared/offline/session";

interface OfflineContextValue {
  userId: string | null;
  rememberUserId: (userId: string) => void;
  /** Tells that a query, identified by `sourceId`, is showing saved data. */
  reportCachedSnapshot: (sourceId: string, savedAt: number) => void;
  /** Tells that the query has live data or is not on screen anymore. */
  clearCachedSnapshot: (sourceId: string) => void;
  clearOfflineState: () => Promise<void>;
}

interface OfflineStatus {
  /** Whether any query on screen is showing saved data. */
  servingCache: boolean;
  savedAt: number | null;
}

const OfflineContext = React.createContext<OfflineContextValue | undefined>(
  undefined,
);

// Apart from the context above, which every query reads, so that a change of
// status doesn't render all of them again.
const OfflineStatusContext = React.createContext<OfflineStatus>({
  servingCache: false,
  savedAt: null,
});

const NO_SNAPSHOTS: ReadonlyMap<string, number> = new Map();

export function OfflineProvider({ children }: { children: React.ReactNode }) {
  const [userId, setUserId] = React.useState<string | null>(() =>
    typeof window === "undefined" ? null : getOfflineUserId(),
  );
  /** When the data shown by each query was saved, by source id. */
  const [snapshots, setSnapshots] = React.useState(NO_SNAPSHOTS);

  const rememberUserId = React.useCallback((nextUserId: string) => {
    setOfflineUserId(nextUserId);
    setUserId(nextUserId);
  }, []);

  const reportCachedSnapshot = React.useCallback(
    (sourceId: string, savedAt: number) =>
      setSnapshots((current) =>
        current.get(sourceId) === savedAt
          ? current
          : new Map(current).set(sourceId, savedAt),
      ),
    [],
  );

  const clearCachedSnapshot = React.useCallback(
    (sourceId: string) =>
      setSnapshots((current) => {
        if (!current.has(sourceId)) return current;
        const next = new Map(current);
        next.delete(sourceId);
        return next;
      }),
    [],
  );

  const clearOfflineState = React.useCallback(async () => {
    const currentUserId = userId ?? getOfflineUserId();
    clearOfflineUserId();
    setUserId(null);
    setSnapshots(NO_SNAPSHOTS);
    if (currentUserId) {
      await clearQueryCacheForUser(currentUserId);
    } else {
      await clearAllQueryCache();
    }
  }, [userId]);

  const value = React.useMemo(
    () => ({
      userId,
      rememberUserId,
      reportCachedSnapshot,
      clearCachedSnapshot,
      clearOfflineState,
    }),
    [
      userId,
      rememberUserId,
      reportCachedSnapshot,
      clearCachedSnapshot,
      clearOfflineState,
    ],
  );

  const servingCache = snapshots.size > 0;
  const savedAt = servingCache ? Math.max(...snapshots.values()) : null;
  const status = React.useMemo(
    () => ({ servingCache, savedAt }),
    [servingCache, savedAt],
  );

  return (
    <OfflineContext.Provider value={value}>
      <OfflineStatusContext.Provider value={status}>
        {children}
      </OfflineStatusContext.Provider>
    </OfflineContext.Provider>
  );
}

export function useOfflineState(): OfflineContextValue {
  const context = React.useContext(OfflineContext);
  if (!context) {
    throw new Error("useOfflineState must be used within OfflineProvider");
  }
  return context;
}

export function useOptionalOfflineState(): OfflineContextValue | null {
  return React.useContext(OfflineContext) ?? null;
}

export function useOfflineStatus(): OfflineStatus {
  return React.useContext(OfflineStatusContext);
}
