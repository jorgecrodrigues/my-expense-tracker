import { Alert } from "@chakra-ui/react";
import { useConvexConnectionState } from "convex/react";
import { useOptionalOfflineState } from "@/shared/offline/OfflineProvider";
import useBrowserOnline from "@/shared/offline/useBrowserOnline";

function formatSavedAt(savedAt: number): string {
  return new Date(savedAt).toLocaleString();
}

export default function ConnectionBanner() {
  const online = useBrowserOnline();
  const { isWebSocketConnected, hasEverConnected, connectionRetries } =
    useConvexConnectionState();
  const offline = useOptionalOfflineState();

  const disconnected =
    !online ||
    (!isWebSocketConnected && (hasEverConnected || connectionRetries > 0));

  if (!disconnected && !offline?.servingCache) {
    return null;
  }

  const showingSaved = Boolean(offline?.servingCache && offline.savedAt);
  const title = !online
    ? "You're offline"
    : !isWebSocketConnected
      ? "Reconnecting"
      : "Showing saved data";
  const description = showingSaved
    ? `Read-only snapshot saved ${formatSavedAt(offline!.savedAt!)}. Changes need a connection.`
    : "Live data and changes need a connection. Cached screens stay available after you reconnect.";

  return (
    <Alert.Root status="warning" borderRadius="0">
      <Alert.Indicator />
      <Alert.Content>
        <Alert.Title>{title}</Alert.Title>
        <Alert.Description>{description}</Alert.Description>
      </Alert.Content>
    </Alert.Root>
  );
}
