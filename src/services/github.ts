import type {
  ApiError,
  GitHubEventDto,
  GitHubProfilePayload,
  GitHubRepoDto,
  GitHubUserDto,
  RateLimitInfo,
} from '../types/github';
import { normalizeAndValidateUsername } from '../lib/url';
import { getCachedProfile, setCachedProfile } from './cache';

const GITHUB_API_BASE = 'https://api.github.com';
const DEFAULT_TIMEOUT_MS = 10_000;
const MAX_REPO_PAGES = 3;
const REPOS_PER_PAGE = 100;
const MIN_REMAINING_FOR_PAGINATION = 10;

export class GitHubApiError extends Error {
  public readonly apiError: ApiError;

  constructor(apiError: ApiError) {
    super(apiError.message);
    this.name = 'GitHubApiError';
    this.apiError = apiError;
  }
}

export interface FetchGitHubOptions {
  fetchFn?: typeof fetch;
  signal?: AbortSignal;
  timeoutMs?: number;
  bypassCache?: boolean;
  nowMs?: number;
}

/**
 * Parses CORS-exposed GitHub rate-limit headers cleanly.
 */
export function parseRateLimitHeaders(
  headers: Headers,
  nowMs: number = Date.now(),
): RateLimitInfo | null {
  const limitRaw = headers.get('x-ratelimit-limit');
  const remainingRaw = headers.get('x-ratelimit-remaining');
  const usedRaw = headers.get('x-ratelimit-used');
  const resetRaw = headers.get('x-ratelimit-reset');
  const retryAfterRaw = headers.get('retry-after');
  const resource = headers.get('x-ratelimit-resource') ?? undefined;

  if (limitRaw === null && remainingRaw === null && resetRaw === null && retryAfterRaw === null) {
    return null;
  }

  const limit = limitRaw !== null ? Number.parseInt(limitRaw, 10) : 60;
  const remaining = remainingRaw !== null ? Number.parseInt(remainingRaw, 10) : 0;
  const used = usedRaw !== null ? Number.parseInt(usedRaw, 10) : Math.max(0, limit - remaining);
  const retryAfterSeconds =
    retryAfterRaw !== null ? Number.parseInt(retryAfterRaw, 10) : undefined;

  let resetAt = nowMs + 60 * 60 * 1000;
  if (resetRaw !== null) {
    const parsedReset = Number.parseInt(resetRaw, 10);
    if (Number.isFinite(parsedReset)) {
      resetAt = parsedReset * 1000;
    }
  } else if (retryAfterSeconds !== undefined && Number.isFinite(retryAfterSeconds)) {
    resetAt = nowMs + retryAfterSeconds * 1000;
  }

  return {
    limit: Number.isFinite(limit) ? limit : 60,
    remaining: Number.isFinite(remaining) ? remaining : 0,
    used: Number.isFinite(used) ? used : 0,
    resetAt,
    resource,
    retryAfterSeconds:
      retryAfterSeconds !== undefined && Number.isFinite(retryAfterSeconds)
        ? retryAfterSeconds
        : undefined,
  };
}

function hasNextPageLink(linkHeader: string | null): boolean {
  if (!linkHeader) return false;
  return /<[^>]+>;\s*rel="next"/i.test(linkHeader);
}

async function fetchJsonWithTimeout(
  url: string,
  fetchFn: typeof fetch,
  timeoutMs: number,
  externalSignal?: AbortSignal,
): Promise<Response> {
  const controller = new AbortController();
  let timedOut = false;

  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  const onExternalAbort = () => {
    controller.abort();
  };

  if (externalSignal) {
    if (externalSignal.aborted) {
      clearTimeout(timer);
      throw new GitHubApiError({
        code: 'NETWORK_ERROR',
        message: 'Request was cancelled.',
      });
    }
    externalSignal.addEventListener('abort', onExternalAbort, { once: true });
  }

  try {
    return await fetchFn(url, {
      method: 'GET',
      headers: {
        Accept: 'application/vnd.github+json',
      },
      signal: controller.signal,
    });
  } catch (err) {
    if (timedOut) {
      throw new GitHubApiError({
        code: 'NETWORK_ERROR',
        message: `GitHub API request timed out after ${Math.round(timeoutMs / 1000)}s.`,
      });
    }
    if (externalSignal?.aborted) {
      throw new GitHubApiError({
        code: 'NETWORK_ERROR',
        message: 'Request was cancelled.',
      });
    }
    const detail = err instanceof Error ? err.message : 'Network error';
    throw new GitHubApiError({
      code: 'NETWORK_ERROR',
      message: `Unable to reach GitHub API (${detail}).`,
    });
  } finally {
    clearTimeout(timer);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }
}

async function toApiError(
  response: Response,
  username: string,
  nowMs: number,
): Promise<GitHubApiError> {
  const rateLimit = parseRateLimitHeaders(response.headers, nowMs) ?? undefined;
  let bodyMessage = '';
  try {
    const json = (await response.json()) as { message?: unknown };
    if (typeof json.message === 'string') {
      bodyMessage = json.message;
    }
  } catch {
    // Non-JSON error response
  }

  if (response.status === 404) {
    return new GitHubApiError({
      code: 'NOT_FOUND',
      status: 404,
      message: `GitHub user "@${username}" was not found.`,
      rateLimit,
    });
  }

  const isSecondaryLimit =
    bodyMessage.toLowerCase().includes('secondary rate limit') ||
    rateLimit?.retryAfterSeconds !== undefined;

  if (
    response.status === 429 ||
    (response.status === 403 && (rateLimit?.remaining === 0 || isSecondaryLimit))
  ) {
    return new GitHubApiError({
      code: 'RATE_LIMITED',
      status: response.status,
      message: isSecondaryLimit
        ? 'GitHub API temporarily throttled requests (secondary rate limit).'
        : 'GitHub API unauthenticated rate limit reached (60 requests/hour).',
      rateLimit,
    });
  }

  return new GitHubApiError({
    code: 'HTTP_ERROR',
    status: response.status,
    message: bodyMessage || `GitHub API returned HTTP ${response.status}.`,
    rateLimit,
  });
}

/**
 * Builds a stale-cache payload if a fresh-failed error is recoverable, else returns null.
 */
export function buildStaleCacheFallback(
  username: string,
  error: ApiError,
  nowMs: number = Date.now(),
): GitHubProfilePayload | null {
  if (error.code === 'NOT_FOUND' || error.code === 'INVALID_USERNAME') {
    return null;
  }
  const cached = getCachedProfile(username, nowMs);
  if (!cached) return null;

  return {
    user: cached.envelope.data.user,
    repos: cached.envelope.data.repos,
    events: cached.envelope.data.events,
    source: 'cache',
    fetchedAt: cached.envelope.fetchedAt,
    rateLimit: error.rateLimit ?? cached.envelope.data.rateLimit,
    truncatedRepos: cached.envelope.data.truncatedRepos,
    totalPublicRepos: cached.envelope.data.totalPublicRepos,
    isStaleCache: true,
    fallbackReason: error,
  };
}

/**
 * Fetches public GitHub profile, repositories (conditionally paginated up to 300),
 * and recent public events (30-day window) with caching and graceful error typing.
 */
export async function fetchGitHubProfile(
  rawUsername: string,
  options: FetchGitHubOptions = {},
): Promise<GitHubProfilePayload> {
  const nowMs = options.nowMs ?? Date.now();
  const fetchFn = options.fetchFn ?? fetch;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  const validation = normalizeAndValidateUsername(rawUsername);
  if (!validation.valid) {
    throw new GitHubApiError({
      code: 'INVALID_USERNAME',
      message: validation.error ?? 'Invalid GitHub username.',
    });
  }

  const username = validation.username;

  if (!options.bypassCache) {
    const cached = getCachedProfile(username, nowMs);
    if (cached && cached.isFresh) {
      return {
        user: cached.envelope.data.user,
        repos: cached.envelope.data.repos,
        events: cached.envelope.data.events,
        source: 'cache',
        fetchedAt: cached.envelope.fetchedAt,
        rateLimit: cached.envelope.data.rateLimit,
        truncatedRepos: cached.envelope.data.truncatedRepos,
        totalPublicRepos: cached.envelope.data.totalPublicRepos,
      };
    }
  }

  const encoded = encodeURIComponent(username);
  const userUrl = `${GITHUB_API_BASE}/users/${encoded}`;
  const reposPage1Url = `${GITHUB_API_BASE}/users/${encoded}/repos?per_page=${REPOS_PER_PAGE}&sort=updated&page=1`;
  const eventsUrl = `${GITHUB_API_BASE}/users/${encoded}/events/public?per_page=100`;

  // Fetch user, first repos page, and public events in parallel
  const [userRes, reposRes, eventsRes] = await Promise.all([
    fetchJsonWithTimeout(userUrl, fetchFn, timeoutMs, options.signal),
    fetchJsonWithTimeout(reposPage1Url, fetchFn, timeoutMs, options.signal),
    fetchJsonWithTimeout(eventsUrl, fetchFn, timeoutMs, options.signal),
  ]);

  if (!userRes.ok) {
    throw await toApiError(userRes, username, nowMs);
  }
  if (!reposRes.ok) {
    throw await toApiError(reposRes, username, nowMs);
  }

  const user = (await userRes.json()) as GitHubUserDto;
  const repos: GitHubRepoDto[] = (await reposRes.json()) as GitHubRepoDto[];

  // Events failure shouldn't break the whole profile unless it's a rate limit
  let events: GitHubEventDto[] = [];
  if (eventsRes.ok) {
    const parsedEvents = (await eventsRes.json()) as unknown;
    events = Array.isArray(parsedEvents) ? (parsedEvents as GitHubEventDto[]) : [];
  } else if (eventsRes.status === 403 || eventsRes.status === 429) {
    // Keep going with empty events if primary profile & repos succeeded,
    // while capturing the latest rate-limit headers below
    events = [];
  }

  let latestRateLimit =
    parseRateLimitHeaders(eventsRes.headers, nowMs) ??
    parseRateLimitHeaders(reposRes.headers, nowMs) ??
    parseRateLimitHeaders(userRes.headers, nowMs);

  // Conditional pagination: up to MAX_REPO_PAGES (300 repos) only if quota >= 10
  let hasMore =
    user.public_repos > repos.length && hasNextPageLink(reposRes.headers.get('link'));
  let nextPage = 2;

  while (
    hasMore &&
    nextPage <= MAX_REPO_PAGES &&
    (latestRateLimit === null || latestRateLimit.remaining >= MIN_REMAINING_FOR_PAGINATION)
  ) {
    const pageUrl = `${GITHUB_API_BASE}/users/${encoded}/repos?per_page=${REPOS_PER_PAGE}&sort=updated&page=${nextPage}`;
    try {
      const pageRes = await fetchJsonWithTimeout(pageUrl, fetchFn, timeoutMs, options.signal);
      const pageLimit = parseRateLimitHeaders(pageRes.headers, nowMs);
      if (pageLimit) {
        latestRateLimit = pageLimit;
      }
      if (!pageRes.ok) {
        break;
      }
      const pageRepos = (await pageRes.json()) as GitHubRepoDto[];
      if (!Array.isArray(pageRepos) || pageRepos.length === 0) {
        break;
      }
      repos.push(...pageRepos);
      hasMore =
        user.public_repos > repos.length && hasNextPageLink(pageRes.headers.get('link'));
      nextPage += 1;
    } catch {
      break;
    }
  }

  const truncatedRepos = user.public_repos > repos.length;

  setCachedProfile(
    username,
    {
      user,
      repos,
      events,
      truncatedRepos,
      totalPublicRepos: user.public_repos,
      rateLimit: latestRateLimit,
    },
    nowMs,
  );

  return {
    user,
    repos,
    events,
    source: 'live',
    fetchedAt: nowMs,
    rateLimit: latestRateLimit,
    truncatedRepos,
    totalPublicRepos: user.public_repos,
  };
}
