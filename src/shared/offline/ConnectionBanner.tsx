import React from "react";
import { Alert } from "@chakra-ui/react";
import { useConvexConnectionState } from "convex/react";
import { useOfflineStatus } from "@/shared/offline/OfflineProvider";
import useBrowserOnline from "@/shared/offline/useBrowserOnline";

/**
 * Pages show saved data for a moment on every visit, and the connection takes
 * a moment on every refresh. Neither is worth a message unless it lasts.
 */
const SHOW_DELAY_MS = 3000;
/** Once on screen, a message stays long enough to be read. */
const MIN_VISIBLE_MS = 4000;

interface Message {
  title: string;
  description: string;
}

/**
 * The message to display, which may come later than `message` and outlast it.
 * An `urgent` one is displayed right away.
 */
function useReadableMessage(
  message: Message | null,
  urgent: boolean,
): Message | null {
  const [visible, setVisible] = React.useState(false);
  const [latest, setLatest] = React.useState(message);
  const shownAt = React.useRef(0);
  const active = message !== null;

  if (
    message &&
    (message.title !== latest?.title ||
      message.description !== latest.description)
  ) {
    setLatest(message);
  }

  React.useEffect(() => {
    if (active === visible) return;

    const update = () => {
      if (active) shownAt.current = Date.now();
      setVisible(active);
    };
    const wait = active
      ? urgent
        ? 0
        : SHOW_DELAY_MS
      : shownAt.current + MIN_VISIBLE_MS - Date.now();
    if (wait <= 0) {
      update();
      return;
    }
    const timer = setTimeout(update, wait);
    return () => clearTimeout(timer);
  }, [active, urgent, visible]);

  return visible ? latest : null;
}

function formatSavedAt(savedAt: number): string {
  return new Date(savedAt).toLocaleString();
}

export default function ConnectionBanner() {
  const online = useBrowserOnline();
  const { isWebSocketConnected, hasEverConnected, connectionRetries } =
    useConvexConnectionState();
  const { servingCache, savedAt } = useOfflineStatus();

  const disconnected =
    !online ||
    (!isWebSocketConnected && (hasEverConnected || connectionRetries > 0));

  const message =
    disconnected || servingCache
      ? {
          title: !online
            ? "You're offline"
            : !isWebSocketConnected
              ? "Reconnecting"
              : "Showing saved data",
          description: savedAt
            ? `Read-only snapshot saved ${formatSavedAt(savedAt)}. Changes need a connection.`
            : "Live data and changes need a connection. Cached screens stay available after you reconnect.",
        }
      : null;

  const displayed = useReadableMessage(message, !online);

  if (!displayed) {
    return null;
  }

  return (
    <Alert.Root status="warning" borderRadius="0">
      <Alert.Indicator />
      <Alert.Content>
        <Alert.Title>{displayed.title}</Alert.Title>
        <Alert.Description>{displayed.description}</Alert.Description>
      </Alert.Content>
    </Alert.Root>
  );
}
