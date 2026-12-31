import React from "react";
import { useConvexAuth } from "convex/react";
import { hasOfflineSession } from "@/shared/offline/session";
import useBrowserOnline from "@/shared/offline/useBrowserOnline";

interface OfflineSessionGateProps {
  loading: React.ReactNode;
  authenticated: React.ReactNode;
  unauthenticated: React.ReactNode;
}

export default function OfflineSessionGate({
  loading,
  authenticated,
  unauthenticated,
}: OfflineSessionGateProps) {
  const { isLoading, isAuthenticated } = useConvexAuth();
  const browserOnline = useBrowserOnline();
  const offlineSession = hasOfflineSession();

  if (isAuthenticated) {
    return <>{authenticated}</>;
  }

  // Keep the cached shell when a previous session is still on disk and Convex
  // cannot confirm auth (offline cold start, or refresh failed without sign-out).
  if (offlineSession && (!browserOnline || !isLoading)) {
    return <>{authenticated}</>;
  }

  if (isLoading) {
    return <>{loading}</>;
  }

  return <>{unauthenticated}</>;
}
