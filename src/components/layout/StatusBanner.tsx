import { AlertTriangle, CheckCircle2, Database, FileText, RefreshCw, Scissors } from 'lucide-react';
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

  let accentBorder = 'border-l-[var(--status-live)]';
  let textColor = 'text-[var(--status-live-text)]';
  let title = 'Live GitHub API';
  let detail = `Updated ${formatRelativeTime(payload.fetchedAt)}`;

  if (source === 'cache') {
    accentBorder = isStaleCache ? 'border-l-[var(--status-demo)]' : 'border-l-[var(--accent)]';
    textColor = isStaleCache ? 'text-[var(--status-demo-text)]' : 'text-[var(--accent)]';
    title = isStaleCache ? 'Stale Cache Fallback' : 'Cached Snapshot';
    detail = isStaleCache
      ? `${fallbackReason?.message ?? 'Live API unavailable'} · Showing snapshot from ${formatRelativeTime(payload.fetchedAt)}`
      : `Served from local cache · Fetched ${formatRelativeTime(payload.fetchedAt)}`;
  } else if (source === 'demo') {
    accentBorder = 'border-l-[var(--status-demo)]';
    textColor = 'text-[var(--status-demo-text)]';
    title = 'Demo Mode';
    detail = 'Curated sample dataset · Enter any GitHub username above to run a live audit';
  } else if (source === 'demo-fallback') {
    accentBorder = 'border-l-[var(--status-error)]';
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
      className={`flex flex-wrap items-center justify-between gap-2.5 rounded-[var(--radius-md)] border border-[var(--border-subtle)] border-l-2 bg-[var(--bg-surface)] px-3.5 py-2 text-xs no-print ${accentBorder}`}
    >
      <div className="flex flex-wrap items-center gap-2 min-w-0">
        <span className={`font-semibold inline-flex items-center gap-1.5 uppercase tracking-wider text-[11px] ${textColor}`}>
          {source === 'cache' ? (
            <Database className="h-3.5 w-3.5" aria-hidden="true" />
          ) : source === 'demo' ? (
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
          ) : source === 'demo-fallback' ? (
            <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {title}
        </span>
        <span className="text-[var(--border-strong)]" aria-hidden="true">|</span>
        <span className="text-[var(--text-secondary)]">{detail}</span>

        {truncatedRepos ? (
          <span className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-0.5 font-mono-data text-[11px] font-medium text-[var(--text-secondary)] tabular-nums">
            <Scissors className="h-3 w-3 text-[var(--status-demo)]" aria-hidden="true" />
            Top {repos.length} of {totalPublicRepos} repos
          </span>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        {rateLimit ? (
          <span
            className={`inline-flex items-center gap-1 rounded-[var(--radius-sm)] border px-2 py-0.5 font-mono-data text-[11px] font-medium tabular-nums ${
              isLowQuota
                ? 'border-[color-mix(in_srgb,var(--status-demo)_45%,transparent)] bg-[var(--status-demo-soft)] text-[var(--status-demo-text)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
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
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)] transition hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)] disabled:cursor-not-allowed disabled:opacity-60"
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
