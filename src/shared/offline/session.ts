const USER_ID_STORAGE_KEY = "__myExpensesOfflineUserId";
const REFRESH_TOKEN_PREFIX = "__convexAuthRefreshToken";

export function getOfflineUserId(): string | null {
  try {
    return window.localStorage.getItem(USER_ID_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setOfflineUserId(userId: string): void {
  try {
    window.localStorage.setItem(USER_ID_STORAGE_KEY, userId);
  } catch {
    // Ignore quota / private-mode failures; live queries still work.
  }
}

export function clearOfflineUserId(): void {
  try {
    window.localStorage.removeItem(USER_ID_STORAGE_KEY);
  } catch {
    // Ignore storage failures on sign-out.
  }
}

export function hasPersistedRefreshToken(): boolean {
  try {
    for (let index = 0; index < window.localStorage.length; index += 1) {
      const key = window.localStorage.key(index);
      if (key?.startsWith(REFRESH_TOKEN_PREFIX) && window.localStorage.getItem(key)) {
        return true;
      }
    }
  } catch {
    return false;
  }
  return false;
}

export function hasOfflineSession(): boolean {
  return hasPersistedRefreshToken() && getOfflineUserId() !== null;
}

export function isBrowserOffline(): boolean {
  return typeof navigator !== "undefined" && navigator.onLine === false;
}
