import { StrictMode, Fragment } from "react";
import { createRoot } from "react-dom/client";
import { ConvexReactClient } from "convex/react";
import { registerSW } from "virtual:pwa-register";
import App from "@/App.tsx";
import ErrorBoundary from "@/shared/components/ErrorBoundary.tsx";
import { Provider as UiProvider } from "@/components/ui/provider.tsx";
import { Toaster } from "@/components/ui/toaster.tsx";
import { ConvexAuthProvider } from "@convex-dev/auth/react";
import { SpeedInsights } from "@vercel/speed-insights/react";
import { OfflineProvider } from "@/shared/offline/OfflineProvider";
import { api } from "../convex/_generated/api";

import "./index.css";

if (import.meta.env.PROD) {
  registerSW({ immediate: true });
}

const convexClient = new ConvexReactClient(
  import.meta.env.VITE_CONVEX_URL as string,
);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <SpeedInsights />
    <ErrorBoundary
      fallback={
        <Fragment>
          <h1>Something went wrong.</h1>
          <p>Please try refreshing the page.</p>
          <button onClick={() => window.location.reload()}>Reload</button>
        </Fragment>
      }
    >
      <ConvexAuthProvider
        client={convexClient}
        api={{
          refreshSession: api.auth.refreshSession,
          signOut: api.auth.signOut,
          isAuthenticated: api.auth.isAuthenticated,
        }}
      >
        <OfflineProvider>
          <UiProvider>
            <App />
            <Toaster />
          </UiProvider>
        </OfflineProvider>
      </ConvexAuthProvider>
    </ErrorBoundary>
  </StrictMode>,
);
