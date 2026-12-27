import { useCallback, useEffect, useRef, useState } from 'react';
import {
  buildDemoPayload,
  DEFAULT_DEMO_USERNAME,
  getDemoProfile,
} from '../data/demoProfiles';
import {
  buildStaleCacheFallback,
  fetchGitHubProfile,
  GitHubApiError,
} from '../services/github';
import {
  getUserQueryParam,
  normalizeAndValidateUsername,
  setUserQueryParam,
} from '../lib/url';
import type { ApiError, GitHubProfilePayload } from '../types/github';

export type ProfileLoadStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface LoadLiveOptions {
  bypassCache?: boolean;
}

export interface UseProfileDataResult {
  status: ProfileLoadStatus;
  payload: GitHubProfilePayload | null;
  error: ApiError | null;
  lastAttemptedUser: string | null;
  loadLiveProfile: (rawInput: string, options?: LoadLiveOptions) => Promise<void>;
  loadDemoProfile: (handle?: string) => void;
  retryLast: () => Promise<void>;
}

/**
 * Profile data state machine with AbortController cancellation, caching,
 * stale-while-error recovery, and graceful demo fallback.
 */
export function useProfileData(): UseProfileDataResult {
  const initialQuery = getUserQueryParam();
  const [status, setStatus] = useState<ProfileLoadStatus>(() =>
    initialQuery ? 'loading' : 'ready',
  );
  const [payload, setPayload] = useState<GitHubProfilePayload | null>(() =>
    initialQuery ? null : buildDemoPayload(DEFAULT_DEMO_USERNAME),
  );
  const [error, setError] = useState<ApiError | null>(null);
  const [lastAttemptedUser, setLastAttemptedUser] = useState<string | null>(
    () => initialQuery ?? DEFAULT_DEMO_USERNAME,
  );

  const abortRef = useRef<AbortController | null>(null);
  const requestIdRef = useRef(0);
  const initializedRef = useRef(false);

  const cancelPending = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
  }, []);

  const loadLiveProfile = useCallback(
    async (rawInput: string, options: LoadLiveOptions = {}) => {
      const validation = normalizeAndValidateUsername(rawInput);
      if (!validation.valid) {
        cancelPending();
        const invalidErr: ApiError = {
          code: 'INVALID_USERNAME',
          message: validation.error ?? 'Invalid GitHub username.',
        };
        setError(invalidErr);
        setLastAttemptedUser(rawInput.trim() || null);
        setStatus('error');
        return;
      }

      const username = validation.username;
      cancelPending();

      const controller = new AbortController();
      abortRef.current = controller;
      const reqId = requestIdRef.current + 1;
      requestIdRef.current = reqId;

      setStatus('loading');
      setError(null);
      setLastAttemptedUser(username);

      try {
        const result = await fetchGitHubProfile(username, {
          signal: controller.signal,
          bypassCache: options.bypassCache,
        });

        if (requestIdRef.current !== reqId || controller.signal.aborted) {
          return;
        }

        setPayload(result);
        setError(null);
        setStatus('ready');
        setUserQueryParam(result.user.login);
      } catch (err) {
        if (requestIdRef.current !== reqId || controller.signal.aborted) {
          return;
        }

        const apiError: ApiError =
          err instanceof GitHubApiError
            ? err.apiError
            : {
                code: 'NETWORK_ERROR',
                message:
                  err instanceof Error
                    ? err.message
                    : 'Unable to fetch data from GitHub API.',
              };

        // Hard user errors (404 / invalid) show recovery UI instead of misleading fallback data
        if (apiError.code === 'NOT_FOUND' || apiError.code === 'INVALID_USERNAME') {
          setPayload(null);
          setError(apiError);
          setStatus('error');
          setUserQueryParam(username);
          return;
        }

        // Recoverable errors (rate limit, network, 5xx): prefer stale cache, else demo fallback
        const staleFallback = buildStaleCacheFallback(username, apiError);
        if (staleFallback) {
          setPayload(staleFallback);
          setError(null);
          setStatus('ready');
          setUserQueryParam(staleFallback.user.login);
          return;
        }

        const fallbackDemo = getDemoProfile(username)
          ? username
          : DEFAULT_DEMO_USERNAME;
        const fallbackPayload = buildDemoPayload(fallbackDemo, {
          isFallback: true,
          fallbackReason: apiError,
        });
        setPayload(fallbackPayload);
        setError(null);
        setStatus('ready');
      }
    },
    [cancelPending],
  );

  const loadDemoProfile = useCallback(
    (handle: string = DEFAULT_DEMO_USERNAME) => {
      cancelPending();
      requestIdRef.current += 1;
      const entry = getDemoProfile(handle);
      const nextPayload = buildDemoPayload(entry ? entry.username : DEFAULT_DEMO_USERNAME);
      setPayload(nextPayload);
      setError(null);
      setLastAttemptedUser(nextPayload.user.login);
      setStatus('ready');
      setUserQueryParam(nextPayload.user.login);
    },
    [cancelPending],
  );

  const retryLast = useCallback(async () => {
    const target = lastAttemptedUser ?? payload?.user.login ?? DEFAULT_DEMO_USERNAME;
    await loadLiveProfile(target, { bypassCache: true });
  }, [lastAttemptedUser, payload?.user.login, loadLiveProfile]);

  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;

    const param = getUserQueryParam();
    if (param) {
      void loadLiveProfile(param);
    }

    return () => {
      cancelPending();
    };
  }, [loadLiveProfile, cancelPending]);

  return {
    status,
    payload,
    error,
    lastAttemptedUser,
    loadLiveProfile,
    loadDemoProfile,
    retryLast,
  };
}
