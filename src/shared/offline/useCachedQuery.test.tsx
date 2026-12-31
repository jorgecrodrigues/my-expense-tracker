// @vitest-environment jsdom
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  render,
  renderHook,
  screen,
  waitFor,
} from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

const { useQueryMock } = vi.hoisted(() => ({
  useQueryMock: vi.fn(),
}));

vi.mock("convex/react", () => ({
  useQuery: useQueryMock,
}));

import { OfflineProvider, useOfflineStatus } from "./OfflineProvider";
import { writeQueryCache, resetMemoryQueryCache } from "./queryCache";
import { setOfflineUserId, clearOfflineUserId } from "./session";
import useCachedQuery from "./useCachedQuery";

afterEach(() => {
  cleanup();
  resetMemoryQueryCache();
  clearOfflineUserId();
  useQueryMock.mockReset();
});

describe("useCachedQuery", () => {
  it("returns the live Convex result when it is available", () => {
    useQueryMock.mockReturnValue([{ id: "live" }]);
    const { result } = renderHook(() =>
      useCachedQuery("expenses:list" as never, { month: 1 } as never),
    );
    expect(result.current).toEqual([{ id: "live" }]);
  });

  it("falls back to the cached snapshot while the live query is loading", async () => {
    setOfflineUserId("user1");
    await writeQueryCache("user1", "expenses:list", { month: 1 }, [
      { id: "cached" },
    ]);
    useQueryMock.mockReturnValue(undefined);

    const { result } = renderHook(() =>
      useCachedQuery("expenses:list" as never, { month: 1 } as never),
    );

    await waitFor(() => {
      expect(result.current).toEqual([{ id: "cached" }]);
    });
  });

  it("does not return the snapshot of other arguments", async () => {
    setOfflineUserId("user1");
    await writeQueryCache("user1", "expenses:list", { month: 1 }, ["january"]);
    useQueryMock.mockReturnValue(undefined);

    const { result, rerender } = renderHook(
      ({ month }) => useCachedQuery("expenses:list" as never, { month } as never),
      { initialProps: { month: 1 } },
    );
    await waitFor(() => expect(result.current).toEqual(["january"]));

    rerender({ month: 2 });
    expect(result.current).toBeUndefined();
  });
});

describe("useCachedQuery with OfflineProvider", () => {
  // Far above what these screens need. The limit turns an endless loop into a
  // failure instead of a frozen test run.
  const MAX_RENDERS = 50;
  let renders = 0;
  let loadingResult: string[] | undefined;

  function Query({ name }: { name: string }) {
    renders += 1;
    if (renders > MAX_RENDERS) throw new Error("Endless render loop");
    const data = useCachedQuery(name as never, { month: 1 } as never);
    return <p>{`${name}: ${JSON.stringify(data ?? null)}`}</p>;
  }

  function Status() {
    return <p>{useOfflineStatus().servingCache ? "saved" : "live"}</p>;
  }

  const wrapper = ({ children }: { children: ReactNode }) => (
    <OfflineProvider>{children}</OfflineProvider>
  );

  it("settles when one query is live and another shows saved data", async () => {
    renders = 0;
    loadingResult = undefined;
    const live = ["live"];
    setOfflineUserId("user1");
    await writeQueryCache("user1", "slow", { month: 1 }, ["cached"]);
    useQueryMock.mockImplementation((name: string) =>
      name === "fast" ? live : loadingResult,
    );

    const screenContent = (
      <>
        <Query name="fast" />
        <Query name="slow" />
        <Status />
      </>
    );
    const { rerender } = render(screenContent, { wrapper });

    expect(await screen.findByText('slow: ["cached"]')).toBeInTheDocument();
    expect(screen.getByText("saved")).toBeInTheDocument();

    const settled = renders;
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
    expect(renders).toBe(settled);

    loadingResult = ["fresh"];
    rerender(
      <>
        <Query name="fast" />
        <Query name="slow" />
        <Status />
      </>,
    );
    expect(screen.getByText('slow: ["fresh"]')).toBeInTheDocument();
    expect(screen.getByText("live")).toBeInTheDocument();
  });

  it("forgets the saved data of a query that left the screen", async () => {
    renders = 0;
    loadingResult = undefined;
    setOfflineUserId("user1");
    await writeQueryCache("user1", "slow", { month: 1 }, ["cached"]);
    useQueryMock.mockReturnValue(undefined);

    const { rerender } = render(
      <>
        <Status />
        <Query name="slow" />
      </>,
      { wrapper },
    );
    expect(await screen.findByText("saved")).toBeInTheDocument();

    rerender(<Status />);
    expect(await screen.findByText("live")).toBeInTheDocument();
  });
});
