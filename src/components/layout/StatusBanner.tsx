import { AlertTriangle, Database, RefreshCw, Scissors, Sparkles } from 'lucide-react';
import { formatRelativeTime, formatResetCountdown } from '../../lib/format';
import type { GitHubProfilePayload } from '../../types/github';

export interface StatusBannerProps {
  payload: GitHubProfilePayload;
  isLoading: boolean;
  onRefresh: () => void;
}

export function StatusBanner({
  payload,
  isLoading,
  onRefresh,
}: StatusBannerProps) {
  const { source, rateLimit, fallbackReason, truncatedRepos, totalPublicRepos, repos, isStaleCache } =
    payload;

  const isLowQuota = rateLimit !== null && rateLimit.remaining <= 10;

  let dotColor = 'var(--status-live)';
  let surfaceStyle =
    'border-[color-mix(in_srgb,var(--status-live)_30%,transparent)] bg-[var(--status-live-soft)]';
  let textColor = 'text-[var(--status-live-text)]';
  let title = 'Live GitHub API';
  let detail = `Updated ${formatRelativeTime(payload.fetchedAt)}`;

  if (source === 'cache') {
    dotColor = isStaleCache ? 'var(--status-demo)' : 'var(--accent)';
    surfaceStyle = isStaleCache
      ? 'border-[color-mix(in_srgb,var(--status-demo)_35%,transparent)] bg-[var(--status-demo-soft)]'
      : 'border-[var(--accent-border)] bg-[var(--accent-soft)]';
    textColor = isStaleCache ? 'text-[var(--status-demo-text)]' : 'text-[var(--accent)]';
    title = isStaleCache ? 'Stale Cache Fallback' : 'Cached Snapshot';
    detail = isStaleCache
      ? `${fallbackReason?.message ?? 'Live API unavailable'} · Showing snapshot from ${formatRelativeTime(payload.fetchedAt)}`
      : `Served from local cache · Fetched ${formatRelativeTime(payload.fetchedAt)}`;
  } else if (source === 'demo') {
    dotColor = 'var(--status-demo)';
    surfaceStyle =
      'border-[color-mix(in_srgb,var(--status-demo)_35%,transparent)] bg-[var(--status-demo-soft)]';
    textColor = 'text-[var(--status-demo-text)]';
    title = 'Demo Mode';
    detail = 'Viewing curated sample profile data · Search any GitHub username for live API analytics';
  } else if (source === 'demo-fallback') {
    dotColor = 'var(--status-error)';
    surfaceStyle =
      'border-[color-mix(in_srgb,var(--status-error)_35%,transparent)] bg-[var(--status-error-soft)]';
    textColor = 'text-[var(--status-error-text)]';
    title = 'Demo Fallback';
    const resetText =
      fallbackReason?.rateLimit?.resetAt
        ? ` (resets ${formatResetCountdown(fallbackReason.rateLimit.resetAt)})`
        : '';
    const rawMsg = (fallbackReason?.message ?? 'GitHub API unavailable').replace(/\.+$/, '');
    detail = `${rawMsg}${resetText}. Showing offline demo profile instead.`;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex flex-wrap items-center justify-between gap-2.5 rounded-[var(--radius-md)] border px-3.5 py-2 text-xs no-print ${surfaceStyle}`}
    >
      <div className="flex flex-wrap items-center gap-2 min-w-0">
        <span
          className="inline-block h-2 w-2 shrink-0 rounded-full"
          style={{ backgroundColor: dotColor }}
          aria-hidden="true"
        />
        <span className={`font-semibold inline-flex items-center gap-1 ${textColor}`}>
          {source === 'cache' ? (
            <Database className="h-3.5 w-3.5" aria-hidden="true" />
          ) : source === 'demo' ? (
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          ) : source === 'demo-fallback' ? (
            <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
          ) : null}
          {title}
        </span>
        <span className="text-[var(--text-secondary)]">{detail}</span>

        {truncatedRepos ? (
          <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 font-mono-data text-[11px] font-medium text-[var(--text-secondary)] tabular-nums">
            <Scissors className="h-3 w-3 text-[var(--status-demo)]" aria-hidden="true" />
            Analyzing top {repos.length} of {totalPublicRepos} public repos
          </span>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        {rateLimit ? (
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono-data text-[11px] font-medium tabular-nums ${
              isLowQuota
                ? 'border-[color-mix(in_srgb,var(--status-demo)_45%,transparent)] bg-[var(--status-demo-soft)] text-[var(--status-demo-text)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
            }`}
          >
            {rateLimit.remaining}/{rateLimit.limit} left · resets{' '}
            {formatResetCountdown(rateLimit.resetAt)}
          </span>
        ) : null}

        <button
          type="button"
          onClick={onRefresh}
          disabled={isLoading}
          className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-primary)] transition hover:bg-[var(--bg-hover)] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RefreshCw
            className={`h-3 w-3 ${isLoading ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          {source === 'demo-fallback' || isStaleCache ? 'Retry Live' : 'Refresh'}
        </button>
      </div>
    </div>
  );
}
