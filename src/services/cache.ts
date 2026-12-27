import type {
  GitHubEventDto,
  GitHubRepoDto,
  GitHubUserDto,
  RateLimitInfo,
} from '../types/github';

export const CACHE_PREFIX = 'devpulse:v1:profile:';
export const FRESH_TTL_MS = 15 * 60 * 1000; // 15 minutes
export const STALE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
export const MAX_CACHE_ENTRIES = 15;

export interface CachedProfileData {
  user: GitHubUserDto;
  repos: GitHubRepoDto[];
  events: GitHubEventDto[];
  truncatedRepos: boolean;
  totalPublicRepos: number;
  rateLimit: RateLimitInfo | null;
}

export interface CacheEnvelope {
  fetchedAt: number;
  lastAccessedAt: number;
  source: 'live';
  data: CachedProfileData;
}

export interface CacheLookupResult {
  envelope: CacheEnvelope;
  isFresh: boolean;
}

// In-memory LRU layer keyed by lowercased username
const memoryCache = new Map<string, CacheEnvelope>();

function normalizeKey(username: string): string {
  return username.trim().toLowerCase();
}

function storageKey(normalizedUsername: string): string {
  return `${CACHE_PREFIX}${normalizedUsername}`;
}

function safeGetStorage(): Storage | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return null;
    }
    return window.localStorage;
  } catch {
    return null;
  }
}

function isValidEnvelope(value: unknown): value is CacheEnvelope {
  if (!value || typeof value !== 'object') return false;
  const env = value as Partial<CacheEnvelope>;
  return (
    typeof env.fetchedAt === 'number' &&
    Number.isFinite(env.fetchedAt) &&
    env.source === 'live' &&
    !!env.data &&
    typeof env.data === 'object' &&
    !!env.data.user &&
    typeof env.data.user.login === 'string' &&
    Array.isArray(env.data.repos) &&
    Array.isArray(env.data.events)
  );
}

function evictExcessMemoryEntries(): void {
  if (memoryCache.size <= MAX_CACHE_ENTRIES) return;
  const sorted = [...memoryCache.entries()].sort(
    (a, b) => a[1].lastAccessedAt - b[1].lastAccessedAt,
  );
  const toRemove = sorted.length - MAX_CACHE_ENTRIES;
  for (let i = 0; i < toRemove; i++) {
    const entry = sorted[i];
    if (entry) {
      memoryCache.delete(entry[0]);
    }
  }
}

function evictExcessStorageEntries(storage: Storage): void {
  try {
    const entries: Array<{ key: string; accessedAt: number }> = [];
    for (let i = 0; i < storage.length; i++) {
      const k = storage.key(i);
      if (!k || !k.startsWith(CACHE_PREFIX)) continue;
      const raw = storage.getItem(k);
      if (!raw) continue;
      try {
        const parsed = JSON.parse(raw) as unknown;
        if (isValidEnvelope(parsed)) {
          entries.push({ key: k, accessedAt: parsed.lastAccessedAt ?? parsed.fetchedAt });
        } else {
          storage.removeItem(k);
        }
      } catch {
        storage.removeItem(k);
      }
    }
    if (entries.length <= MAX_CACHE_ENTRIES) return;
    entries.sort((a, b) => a.accessedAt - b.accessedAt);
    const toRemove = entries.length - MAX_CACHE_ENTRIES;
    for (let i = 0; i < toRemove; i++) {
      const entry = entries[i];
      if (entry) {
        storage.removeItem(entry.key);
      }
    }
  } catch {
    // Ignore storage errors (private mode / quota)
  }
}

/**
 * Reads a cached profile if it is within the stale-while-error TTL (24h).
 * Marks `isFresh: true` when within the fresh TTL (15m).
 */
export function getCachedProfile(
  username: string,
  nowMs: number = Date.now(),
): CacheLookupResult | null {
  const key = normalizeKey(username);
  if (!key) return null;

  let envelope = memoryCache.get(key);

  if (!envelope) {
    const storage = safeGetStorage();
    if (storage) {
      try {
        const raw = storage.getItem(storageKey(key));
        if (raw) {
          const parsed = JSON.parse(raw) as unknown;
          if (isValidEnvelope(parsed)) {
            envelope = parsed;
            memoryCache.set(key, envelope);
          } else {
            storage.removeItem(storageKey(key));
          }
        }
      } catch {
        // Corrupt JSON or blocked storage — clean up safely
        try {
          storage.removeItem(storageKey(key));
        } catch {
          // ignore
        }
      }
    }
  }

  if (!envelope) return null;

  const ageMs = nowMs - envelope.fetchedAt;
  if (ageMs > STALE_TTL_MS || ageMs < -60_000) {
    // Expired beyond stale-while-error window (or far-future clock skew)
    memoryCache.delete(key);
    const storage = safeGetStorage();
    if (storage) {
      try {
        storage.removeItem(storageKey(key));
      } catch {
        // ignore
      }
    }
    return null;
  }

  // Update LRU access timestamp
  const updated: CacheEnvelope = { ...envelope, lastAccessedAt: nowMs };
  memoryCache.set(key, updated);
  const storage = safeGetStorage();
  if (storage) {
    try {
      storage.setItem(storageKey(key), JSON.stringify(updated));
    } catch {
      // Ignore quota errors on touch
    }
  }

  return {
    envelope: updated,
    isFresh: ageMs <= FRESH_TTL_MS,
  };
}

/**
 * Stores a live profile snapshot in both memory and safe localStorage with LRU eviction.
 */
export function setCachedProfile(
  username: string,
  data: CachedProfileData,
  nowMs: number = Date.now(),
): void {
  const key = normalizeKey(username);
  if (!key) return;

  const envelope: CacheEnvelope = {
    fetchedAt: nowMs,
    lastAccessedAt: nowMs,
    source: 'live',
    data,
  };

  memoryCache.set(key, envelope);
  evictExcessMemoryEntries();

  const storage = safeGetStorage();
  if (!storage) return;

  try {
    storage.setItem(storageKey(key), JSON.stringify(envelope));
    evictExcessStorageEntries(storage);
  } catch {
    // Attempt to evict existing cache entries once on quota exceeded
    try {
      evictExcessStorageEntries(storage);
      storage.setItem(storageKey(key), JSON.stringify(envelope));
    } catch {
      // Still failed (quota full or disabled) — keep in-memory cache silently
    }
  }
}

/**
 * Clears all DevPulse profile cache entries from memory and localStorage.
 */
export function clearProfileCache(): void {
  memoryCache.clear();
  const storage = safeGetStorage();
  if (!storage) return;
  try {
    const keysToDelete: string[] = [];
    for (let i = 0; i < storage.length; i++) {
      const k = storage.key(i);
      if (k && k.startsWith(CACHE_PREFIX)) {
        keysToDelete.push(k);
      }
    }
    for (const k of keysToDelete) {
      storage.removeItem(k);
    }
  } catch {
    // ignore
  }
}
