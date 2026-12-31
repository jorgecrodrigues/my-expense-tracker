// @vitest-environment jsdom
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

let online = true;
let connected = true;

vi.mock("@/shared/offline/useBrowserOnline", () => ({
  default: () => online,
}));

vi.mock("convex/react", () => ({
  useConvexConnectionState: () => ({
    isWebSocketConnected: connected,
    hasEverConnected: true,
    connectionRetries: connected ? 0 : 1,
  }),
}));

vi.mock("@chakra-ui/react", () => ({
  Alert: {
    Root: ({ children }: { children: ReactNode }) => (
      <div role="status">{children}</div>
    ),
    Indicator: () => null,
    Content: ({ children }: { children: ReactNode }) => <div>{children}</div>,
    Title: ({ children }: { children: ReactNode }) => <div>{children}</div>,
    Description: ({ children }: { children: ReactNode }) => (
      <div>{children}</div>
    ),
  },
}));

import ConnectionBanner from "./ConnectionBanner";

beforeEach(() => {
  online = true;
  connected = true;
});

afterEach(() => {
  cleanup();
});

describe("ConnectionBanner", () => {
  it("renders nothing while the app is online and connected", () => {
    const { container } = render(<ConnectionBanner />);
    expect(container).toBeEmptyDOMElement();
  });

  it("warns when the browser is offline", () => {
    online = false;
    render(<ConnectionBanner />);
    expect(screen.getByText("You're offline")).toBeInTheDocument();
  });
});
