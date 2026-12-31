import { useConvexConnectionState } from "convex/react";
import { toaster } from "@/components/ui/toaster";
import useBrowserOnline from "@/shared/offline/useBrowserOnline";

export const OFFLINE_WRITE_MESSAGE =
  "Connect to the internet to make changes.";

export default function useOfflineWrites() {
  const online = useBrowserOnline();
  const { isWebSocketConnected } = useConvexConnectionState();
  const canWrite = online && isWebSocketConnected;

  const notifyOffline = () => {
    toaster.create({
      type: "warning",
      title: "You're offline",
      description: OFFLINE_WRITE_MESSAGE,
    });
  };

  const guardWrite = () => {
    if (canWrite) return true;
    notifyOffline();
    return false;
  };

  return { canWrite, guardWrite, notifyOffline };
}
