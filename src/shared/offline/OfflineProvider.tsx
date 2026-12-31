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
  savedAt: number | null;
  servingCache: boolean;
  rememberUserId: (userId: string) => void;
  reportCachedSnapshot: (savedAt: number) => void;
  reportLiveData: () => void;
  clearOfflineState: () => Promise<void>;
}

const OfflineContext = React.createContext<OfflineContextValue | undefined>(
  undefined,
);

export function OfflineProvider({ children }: { children: React.ReactNode }) {
  const [userId, setUserId] = React.useState<string | null>(() =>
    typeof window === "undefined" ? null : getOfflineUserId(),
  );
  const [savedAt, setSavedAt] = React.useState<number | null>(null);
  const [servingCache, setServingCache] = React.useState(false);

  const rememberUserId = React.useCallback((nextUserId: string) => {
    setOfflineUserId(nextUserId);
    setUserId(nextUserId);
  }, []);

  const reportCachedSnapshot = React.useCallback((nextSavedAt: number) => {
    setServingCache(true);
    setSavedAt((current) =>
      current === null ? nextSavedAt : Math.max(current, nextSavedAt),
    );
  }, []);

  const reportLiveData = React.useCallback(() => {
    setServingCache(false);
  }, []);

  const clearOfflineState = React.useCallback(async () => {
    const currentUserId = userId ?? getOfflineUserId();
    clearOfflineUserId();
    setUserId(null);
    setSavedAt(null);
    setServingCache(false);
    if (currentUserId) {
      await clearQueryCacheForUser(currentUserId);
    } else {
      await clearAllQueryCache();
    }
  }, [userId]);

  const value = React.useMemo(
    () => ({
      userId,
      savedAt,
      servingCache,
      rememberUserId,
      reportCachedSnapshot,
      reportLiveData,
      clearOfflineState,
    }),
    [
      userId,
      savedAt,
      servingCache,
      rememberUserId,
      reportCachedSnapshot,
      reportLiveData,
      clearOfflineState,
    ],
  );

  return (
    <OfflineContext.Provider value={value}>{children}</OfflineContext.Provider>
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
