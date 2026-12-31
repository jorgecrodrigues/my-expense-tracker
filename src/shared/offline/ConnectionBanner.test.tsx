// @vitest-environment jsdom
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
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

function wait(milliseconds: number) {
  act(() => {
    vi.advanceTimersByTime(milliseconds);
  });
}

beforeEach(() => {
  vi.useFakeTimers();
  online = true;
  connected = true;
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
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

  it("stays hidden when the connection comes back quickly", () => {
    connected = false;
    const { rerender } = render(<ConnectionBanner />);
    wait(2900);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();

    connected = true;
    rerender(<ConnectionBanner />);
    wait(10_000);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("appears when the connection stays down", () => {
    connected = false;
    render(<ConnectionBanner />);
    wait(3000);
    expect(screen.getByText("Reconnecting")).toBeInTheDocument();
  });

  it("stays long enough to be read when the problem ends right after", () => {
    connected = false;
    const { rerender } = render(<ConnectionBanner />);
    wait(3000);

    connected = true;
    rerender(<ConnectionBanner />);
    wait(3900);
    expect(screen.getByText("Reconnecting")).toBeInTheDocument();

    wait(100);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("leaves at once when it was already on screen long enough", () => {
    online = false;
    const { rerender } = render(<ConnectionBanner />);
    wait(10_000);

    online = true;
    rerender(<ConnectionBanner />);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});
