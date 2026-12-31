// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

let auth = { isLoading: false, isAuthenticated: false };
let online = true;

vi.mock("convex/react", () => ({
  useConvexAuth: () => auth,
}));

vi.mock("@/shared/offline/useBrowserOnline", () => ({
  default: () => online,
}));

import OfflineSessionGate from "./OfflineSessionGate";

function renderGate() {
  return render(
    <OfflineSessionGate
      loading={<div>Loading</div>}
      authenticated={<div>App shell</div>}
      unauthenticated={<div>Sign in</div>}
    />,
  );
}

beforeEach(() => {
  auth = { isLoading: false, isAuthenticated: false };
  online = true;
  window.localStorage.clear();
});

afterEach(() => {
  cleanup();
});

describe("OfflineSessionGate", () => {
  it("shows the loading screen while auth is loading online", () => {
    auth = { isLoading: true, isAuthenticated: false };
    renderGate();
    expect(screen.getByText("Loading")).toBeInTheDocument();
  });

  it("shows the app when Convex confirms authentication", () => {
    auth = { isLoading: false, isAuthenticated: true };
    renderGate();
    expect(screen.getByText("App shell")).toBeInTheDocument();
  });

  it("shows sign-in when there is no local session", () => {
    renderGate();
    expect(screen.getByText("Sign in")).toBeInTheDocument();
  });

  it("opens the cached shell offline when a local session exists", () => {
    online = false;
    auth = { isLoading: true, isAuthenticated: false };
    window.localStorage.setItem(
      "__convexAuthRefreshToken_httpsconvexcloud",
      "refresh",
    );
    window.localStorage.setItem("__myExpensesOfflineUserId", "user1");
    renderGate();
    expect(screen.getByText("App shell")).toBeInTheDocument();
  });
});
