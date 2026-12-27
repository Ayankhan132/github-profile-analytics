import { describe, expect, it, beforeEach, vi } from 'vitest';
import {
  CACHE_PREFIX,
  FRESH_TTL_MS,
  MAX_CACHE_ENTRIES,
  STALE_TTL_MS,
  clearProfileCache,
  getCachedProfile,
  setCachedProfile,
  type CachedProfileData,
} from '../../src/services/cache';
import { buildDemoPayload } from '../../src/data/demoProfiles';

function makeData(login: string): CachedProfileData {
  const demo = buildDemoPayload('maya-lin-dev');
  return {
    user: { ...demo.user, login },
    repos: demo.repos.slice(0, 2),
    events: demo.events.slice(0, 2),
    truncatedRepos: false,
    totalPublicRepos: 2,
    rateLimit: { limit: 60, remaining: 55, used: 5, resetAt: Date.now() + 3600_000 },
  };
}

describe('profile cache (TTL + LRU + safe storage)', () => {
  beforeEach(() => {
    clearProfileCache();
    window.localStorage.clear();
  });

  it('returns fresh hit within 15m, stale hit within 24h, and null after 24h', () => {
    const t0 = 1_700_000_000_000;
    setCachedProfile('Octocat', makeData('octocat'), t0);

    const fresh = getCachedProfile('octocat', t0 + FRESH_TTL_MS - 1000);
    expect(fresh).not.toBeNull();
    expect(fresh?.isFresh).toBe(true);
    expect(fresh?.envelope.data.user.login).toBe('octocat');

    const stale = getCachedProfile('OCTOCAT', t0 + FRESH_TTL_MS + 1000);
    expect(stale).not.toBeNull();
    expect(stale?.isFresh).toBe(false);

    const expired = getCachedProfile('octocat', t0 + STALE_TTL_MS + 1000);
    expect(expired).toBeNull();
  });

  it('recovers gracefully from corrupt JSON in localStorage', () => {
    window.localStorage.setItem(`${CACHE_PREFIX}broken`, '{not valid json!!!');
    expect(getCachedProfile('broken')).toBeNull();
    expect(window.localStorage.getItem(`${CACHE_PREFIX}broken`)).toBeNull();
  });

  it('catches localStorage quota errors without throwing and keeps memory cache', () => {
    const t0 = 1_700_000_000_000;
    const setItemSpy = vi
      .spyOn(Storage.prototype, 'setItem')
      .mockImplementation(() => {
        throw new DOMException('QuotaExceededError', 'QuotaExceededError');
      });

    expect(() => setCachedProfile('quotafallback', makeData('quotafallback'), t0)).not.toThrow();
    const hit = getCachedProfile('quotafallback', t0 + 1000);
    expect(hit?.isFresh).toBe(true);
    expect(hit?.envelope.data.user.login).toBe('quotafallback');

    setItemSpy.mockRestore();
  });

  it('evicts oldest entries beyond MAX_CACHE_ENTRIES (15)', () => {
    const t0 = 1_700_000_000_000;
    for (let i = 0; i < MAX_CACHE_ENTRIES + 3; i++) {
      setCachedProfile(`user-${i}`, makeData(`user-${i}`), t0 + i * 1000);
    }

    // Oldest 3 entries should be evicted
    expect(getCachedProfile('user-0', t0 + 50_000)).toBeNull();
    expect(getCachedProfile('user-1', t0 + 50_000)).toBeNull();
    expect(getCachedProfile('user-2', t0 + 50_000)).toBeNull();

    // Newest entries remain
    expect(getCachedProfile(`user-${MAX_CACHE_ENTRIES + 2}`, t0 + 50_000)).not.toBeNull();
  });
});
