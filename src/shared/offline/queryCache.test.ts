import { afterEach, describe, expect, it } from "vitest";
import {
  queryCacheKey,
  readQueryCache,
  resetMemoryQueryCache,
  sanitizeCachedQueryData,
  stableStringify,
  writeQueryCache,
  clearQueryCacheForUser,
} from "./queryCache";

afterEach(() => {
  resetMemoryQueryCache();
});

describe("queryCache", () => {
  it("builds a stable key regardless of argument key order", () => {
    expect(stableStringify({ b: 2, a: 1 })).toBe(stableStringify({ a: 1, b: 2 }));
    expect(queryCacheKey("user1", "expenses:list", { year: 2026 })).toBe(
      queryCacheKey("user1", "expenses:list", { year: 2026 }),
    );
  });

  it("stores and reads a snapshot for a user", async () => {
    await writeQueryCache("user1", "expenses:get", { month: 1 }, [{ id: "a" }]);
    const entry = await readQueryCache("user1", "expenses:get", { month: 1 });
    expect(entry?.data).toEqual([{ id: "a" }]);
    expect(entry?.savedAt).toBeGreaterThan(0);
  });

  it("does not return another user's snapshot", async () => {
    await writeQueryCache("user1", "expenses:get", {}, ["mine"]);
    expect(await readQueryCache("user2", "expenses:get", {})).toBeUndefined();
  });

  it("strips storage URLs from cached expense files", () => {
    expect(
      sanitizeCachedQueryData("expensesfiles:getExpenseFiles", [
        { filename: "a.pdf", url: "https://files.example/a" },
      ]),
    ).toEqual([{ filename: "a.pdf", url: null }]);
  });

  it("clears only the signed-out user's entries", async () => {
    await writeQueryCache("user1", "q", {}, 1);
    await writeQueryCache("user2", "q", {}, 2);
    await clearQueryCacheForUser("user1");
    expect(await readQueryCache("user1", "q", {})).toBeUndefined();
    expect((await readQueryCache("user2", "q", {}))?.data).toBe(2);
  });
});
