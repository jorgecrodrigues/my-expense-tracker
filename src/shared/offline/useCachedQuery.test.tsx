// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, renderHook, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

const { useQueryMock } = vi.hoisted(() => ({
  useQueryMock: vi.fn(),
}));

vi.mock("convex/react", () => ({
  useQuery: useQueryMock,
}));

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
});
