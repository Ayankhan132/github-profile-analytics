import { describe, expect, it, beforeEach, vi } from 'vitest';
import {
  GitHubApiError,
  buildStaleCacheFallback,
  fetchGitHubProfile,
  parseRateLimitHeaders,
} from '../../src/services/github';
import { clearProfileCache } from '../../src/services/cache';
import { buildDemoPayload } from '../../src/data/demoProfiles';

function mockResponse(
  body: unknown,
  init: { status?: number; headers?: Record<string, string> } = {},
): Response {
  return new Response(JSON.stringify(body), {
    status: init.status ?? 200,
    headers: {
      'content-type': 'application/json',
      ...init.headers,
    },
  });
}

describe('parseRateLimitHeaders', () => {
  it('parses CORS-exposed GitHub rate limit headers', () => {
    const headers = new Headers({
      'x-ratelimit-limit': '60',
      'x-ratelimit-remaining': '42',
      'x-ratelimit-used': '18',
      'x-ratelimit-reset': '1798404837',
      'x-ratelimit-resource': 'core',
    });
    const info = parseRateLimitHeaders(headers);
    expect(info).toEqual({
      limit: 60,
      remaining: 42,
      used: 18,
      resetAt: 1798404837 * 1000,
      resource: 'core',
      retryAfterSeconds: undefined,
    });
  });

  it('returns null when no rate limit headers are present', () => {
    expect(parseRateLimitHeaders(new Headers())).toBeNull();
  });
});

describe('fetchGitHubProfile', () => {
  const demo = buildDemoPayload('maya-lin-dev');
  const nowMs = Date.parse('2026-12-27T18:00:00Z');

  beforeEach(() => {
    clearProfileCache();
    window.localStorage.clear();
  });

  it('rejects invalid usernames before calling fetch', async () => {
    const fetchFn = vi.fn<typeof fetch>();
    await expect(
      fetchGitHubProfile('-bad--name-', { fetchFn, nowMs }),
    ).rejects.toMatchObject({
      apiError: { code: 'INVALID_USERNAME' },
    });
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('fetches profile, repos, and events in parallel and caches the result', async () => {
    const headers = {
      'x-ratelimit-limit': '60',
      'x-ratelimit-remaining': '57',
      'x-ratelimit-used': '3',
      'x-ratelimit-reset': String(Math.floor(nowMs / 1000) + 1800),
    };
    const fetchFn = vi.fn<typeof fetch>().mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('/repos?')) {
        return mockResponse(demo.repos.slice(0, 3), { headers });
      }
      if (url.includes('/events/public')) {
        return mockResponse(demo.events.slice(0, 4), { headers });
      }
      return mockResponse({ ...demo.user, public_repos: 3 }, { headers });
    });

    const first = await fetchGitHubProfile('https://github.com/maya-lin-dev', {
      fetchFn,
      nowMs,
    });
    expect(first.source).toBe('live');
    expect(first.repos).toHaveLength(3);
    expect(first.events).toHaveLength(4);
    expect(first.rateLimit?.remaining).toBe(57);
    expect(first.truncatedRepos).toBe(false);
    expect(fetchFn).toHaveBeenCalledTimes(3);

    // Second call within TTL hits cache with 0 extra fetch calls
    const second = await fetchGitHubProfile('maya-lin-dev', {
      fetchFn,
      nowMs: nowMs + 60_000,
    });
    expect(second.source).toBe('cache');
    expect(fetchFn).toHaveBeenCalledTimes(3);
  });

  it('paginates conditionally up to 3 pages only when remaining >= 10', async () => {
    const fetchFn = vi.fn<typeof fetch>().mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('&page=1')) {
        return mockResponse(demo.repos.slice(0, 2), {
          headers: {
            'x-ratelimit-limit': '60',
            'x-ratelimit-remaining': '25',
            'x-ratelimit-used': '35',
            link: '<https://api.github.com/users/big/repos?page=2>; rel="next"',
          },
        });
      }
      if (url.includes('&page=2')) {
        return mockResponse(demo.repos.slice(2, 4), {
          headers: {
            'x-ratelimit-limit': '60',
            'x-ratelimit-remaining': '5', // drops below 10 -> stop paginating
            'x-ratelimit-used': '55',
            link: '<https://api.github.com/users/big/repos?page=3>; rel="next"',
          },
        });
      }
      if (url.includes('/events/public')) {
        return mockResponse([], {
          headers: { 'x-ratelimit-limit': '60', 'x-ratelimit-remaining': '25' },
        });
      }
      return mockResponse(
        { ...demo.user, login: 'big', public_repos: 250 },
        { headers: { 'x-ratelimit-limit': '60', 'x-ratelimit-remaining': '25' } },
      );
    });

    const result = await fetchGitHubProfile('big', { fetchFn, nowMs });
    expect(result.repos).toHaveLength(4);
    expect(result.truncatedRepos).toBe(true);
    // Page 3 should NOT have been fetched because remaining fell to 5
    expect(fetchFn.mock.calls.some(([u]) => String(u).includes('page=3'))).toBe(false);
  });

  it('maps 404 to NOT_FOUND and 403/429 rate-limit responses to RATE_LIMITED', async () => {
    const fetch404 = vi.fn<typeof fetch>().mockResolvedValue(
      mockResponse({ message: 'Not Found' }, { status: 404 }),
    );
    await expect(fetchGitHubProfile('missing-user', { fetchFn: fetch404, nowMs })).rejects.toMatchObject({
      apiError: { code: 'NOT_FOUND', status: 404 },
    });

    const fetch403 = vi.fn<typeof fetch>().mockResolvedValue(
      mockResponse(
        { message: 'API rate limit exceeded' },
        {
          status: 403,
          headers: {
            'x-ratelimit-limit': '60',
            'x-ratelimit-remaining': '0',
            'x-ratelimit-reset': String(Math.floor(nowMs / 1000) + 900),
          },
        },
      ),
    );
    await expect(fetchGitHubProfile('someone', { fetchFn: fetch403, nowMs })).rejects.toMatchObject({
      apiError: { code: 'RATE_LIMITED', status: 403 },
    });

    const fetch429 = vi.fn<typeof fetch>().mockResolvedValue(
      mockResponse(
        { message: 'You have exceeded a secondary rate limit' },
        { status: 429, headers: { 'retry-after': '60' } },
      ),
    );
    await expect(fetchGitHubProfile('someone2', { fetchFn: fetch429, nowMs })).rejects.toMatchObject({
      apiError: { code: 'RATE_LIMITED', status: 429 },
    });
  });

  it('handles HTTP 500, network failures, and timeouts distinctly', async () => {
    const fetch500 = vi.fn<typeof fetch>().mockResolvedValue(
      mockResponse({ message: 'Server error' }, { status: 500 }),
    );
    await expect(fetchGitHubProfile('boom', { fetchFn: fetch500, nowMs })).rejects.toBeInstanceOf(
      GitHubApiError,
    );

    const fetchNet = vi.fn<typeof fetch>().mockRejectedValue(new TypeError('Failed to fetch'));
    await expect(fetchGitHubProfile('offline', { fetchFn: fetchNet, nowMs })).rejects.toMatchObject({
      apiError: { code: 'NETWORK_ERROR' },
    });

    const fetchSlow = vi.fn<typeof fetch>().mockImplementation(
      (_url, init) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            reject(new DOMException('Aborted', 'AbortError'));
          });
        }),
    );
    await expect(
      fetchGitHubProfile('slow', { fetchFn: fetchSlow, timeoutMs: 25, nowMs }),
    ).rejects.toMatchObject({
      apiError: { code: 'NETWORK_ERROR', message: expect.stringContaining('timed out') },
    });
  });

  it('serves stale cache fallback on rate limit or network error, but never on 404', async () => {
    const headers = { 'x-ratelimit-limit': '60', 'x-ratelimit-remaining': '50' };
    const fetchOk = vi.fn<typeof fetch>().mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('/repos?')) return mockResponse(demo.repos.slice(0, 1), { headers });
      if (url.includes('/events/public')) return mockResponse([], { headers });
      return mockResponse({ ...demo.user, public_repos: 1 }, { headers });
    });

    await fetchGitHubProfile('maya-lin-dev', { fetchFn: fetchOk, nowMs });

    const later = nowMs + 60 * 60_000; // 1 hour later (stale, within 24h)
    const fallback = buildStaleCacheFallback(
      'maya-lin-dev',
      { code: 'RATE_LIMITED', message: 'Rate limited', status: 403 },
      later,
    );
    expect(fallback).not.toBeNull();
    expect(fallback?.source).toBe('cache');
    expect(fallback?.isStaleCache).toBe(true);

    const noFallbackFor404 = buildStaleCacheFallback(
      'maya-lin-dev',
      { code: 'NOT_FOUND', message: 'Not found', status: 404 },
      later,
    );
    expect(noFallbackFor404).toBeNull();
  });
});
