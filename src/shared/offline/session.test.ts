// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import {
  clearOfflineUserId,
  getOfflineUserId,
  hasOfflineSession,
  hasPersistedRefreshToken,
  setOfflineUserId,
} from "./session";

afterEach(() => {
  window.localStorage.clear();
});

describe("offline session", () => {
  it("detects a namespaced Convex refresh token", () => {
    expect(hasPersistedRefreshToken()).toBe(false);
    window.localStorage.setItem(
      "__convexAuthRefreshToken_httpsconvexcloud",
      "refresh",
    );
    expect(hasPersistedRefreshToken()).toBe(true);
  });

  it("requires both a refresh token and a stored user id", () => {
    window.localStorage.setItem(
      "__convexAuthRefreshToken_httpsconvexcloud",
      "refresh",
    );
    expect(hasOfflineSession()).toBe(false);
    setOfflineUserId("user1");
    expect(getOfflineUserId()).toBe("user1");
    expect(hasOfflineSession()).toBe(true);
    clearOfflineUserId();
    expect(hasOfflineSession()).toBe(false);
  });
});
