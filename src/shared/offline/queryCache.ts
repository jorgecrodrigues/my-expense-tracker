const DB_NAME = "my-expenses-offline";
const STORE_NAME = "queries";
const DB_VERSION = 1;

export interface QueryCacheEntry<T = unknown> {
  data: T;
  savedAt: number;
}

const memoryStore = new Map<string, QueryCacheEntry>();
/** Last result saved for each key, as received from Convex. */
const savedResults = new Map<string, unknown>();
/** Reads in progress, shared by the components that use the same query. */
const pendingReads = new Map<string, Promise<QueryCacheEntry | undefined>>();

export function queryCacheKey(
  userId: string,
  functionName: string,
  args: unknown,
): string {
  return `${userId}::${functionName}::${stableStringify(args)}`;
}

export function stableStringify(value: unknown): string {
  return JSON.stringify(sortValue(value));
}

function sortValue(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sortValue);
  }
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([key, nested]) => [key, sortValue(nested)]),
    );
  }
  return value;
}

export function sanitizeCachedQueryData(
  functionName: string,
  data: unknown,
): unknown {
  if (!functionName.includes("getExpenseFiles") || !Array.isArray(data)) {
    return data;
  }
  return data.map((file) => {
    if (!file || typeof file !== "object") return file;
    return { ...(file as Record<string, unknown>), url: null };
  });
}

function canUseIndexedDb(): boolean {
  return typeof indexedDB !== "undefined";
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("IndexedDB open failed"));
  });
}

async function withStore<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T> | void,
): Promise<T | undefined> {
  const db = await openDatabase();
  try {
    return await new Promise<T | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, mode);
      const store = tx.objectStore(STORE_NAME);
      const request = run(store);
      tx.oncomplete = () => {
        resolve(request ? (request.result as T) : undefined);
      };
      tx.onerror = () => reject(tx.error ?? new Error("IndexedDB transaction failed"));
      if (request) {
        request.onerror = () =>
          reject(request.error ?? new Error("IndexedDB request failed"));
      }
    });
  } finally {
    db.close();
  }
}

export async function writeQueryCache(
  userId: string,
  functionName: string,
  args: unknown,
  data: unknown,
): Promise<QueryCacheEntry> {
  const key = queryCacheKey(userId, functionName, args);
  // Every row of a table may use the same query and receive the same result.
  const saved = memoryStore.get(key);
  if (saved && savedResults.has(key) && savedResults.get(key) === data) {
    return saved;
  }

  const entry: QueryCacheEntry = {
    data: sanitizeCachedQueryData(functionName, data),
    savedAt: Date.now(),
  };
  memoryStore.set(key, entry);
  savedResults.set(key, data);

  if (!canUseIndexedDb()) {
    return entry;
  }

  try {
    await withStore("readwrite", (store) => {
      store.put(entry, key);
    });
  } catch {
    // Keep the in-memory copy if IndexedDB is unavailable.
  }
  return entry;
}

export async function readQueryCache<T>(
  userId: string,
  functionName: string,
  args: unknown,
): Promise<QueryCacheEntry<T> | undefined> {
  const key = queryCacheKey(userId, functionName, args);
  const memoryHit = memoryStore.get(key) as QueryCacheEntry<T> | undefined;
  if (memoryHit) return memoryHit;

  if (!canUseIndexedDb()) {
    return undefined;
  }

  let read = pendingReads.get(key);
  if (!read) {
    read = readStoredEntry(key).finally(() => pendingReads.delete(key));
    pendingReads.set(key, read);
  }
  return read as Promise<QueryCacheEntry<T> | undefined>;
}

async function readStoredEntry(
  key: string,
): Promise<QueryCacheEntry | undefined> {
  try {
    const stored = await withStore<QueryCacheEntry>("readonly", (store) =>
      store.get(key),
    );
    // A live result may have been saved in the meantime.
    const newer = memoryStore.get(key);
    if (newer) return newer;
    if (stored) memoryStore.set(key, stored);
    return stored;
  } catch {
    return undefined;
  }
}

export async function clearQueryCacheForUser(userId: string): Promise<void> {
  const prefix = `${userId}::`;
  for (const key of [...memoryStore.keys()]) {
    if (key.startsWith(prefix)) {
      memoryStore.delete(key);
      savedResults.delete(key);
    }
  }

  if (!canUseIndexedDb()) return;

  try {
    const db = await openDatabase();
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readwrite");
        const store = tx.objectStore(STORE_NAME);
        const request = store.getAllKeys();
        request.onsuccess = () => {
          for (const key of request.result) {
            if (typeof key === "string" && key.startsWith(prefix)) {
              store.delete(key);
            }
          }
        };
        tx.oncomplete = () => resolve();
        tx.onerror = () =>
          reject(tx.error ?? new Error("IndexedDB clear failed"));
      });
    } finally {
      db.close();
    }
  } catch {
    // Sign-out should still succeed if the cache cannot be cleared.
  }
}

export async function clearAllQueryCache(): Promise<void> {
  resetMemoryQueryCache();
  if (!canUseIndexedDb()) return;
  try {
    const db = await openDatabase();
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readwrite");
        tx.objectStore(STORE_NAME).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () =>
          reject(tx.error ?? new Error("IndexedDB clear failed"));
      });
    } finally {
      db.close();
    }
  } catch {
    // Ignore cache-clear failures.
  }
}

export function resetMemoryQueryCache(): void {
  memoryStore.clear();
  savedResults.clear();
  pendingReads.clear();
}
