import {
  Archive,
  CircleDot,
  Clock,
  ExternalLink,
  GitFork,
  Scale,
  Star,
} from 'lucide-react';
import { getLanguageColor } from '../../lib/analytics';
import { formatCompactNumber, formatRelativeTime } from '../../lib/format';
import { sanitizeExternalUrl } from '../../lib/url';
import { HealthBadge } from '../health/HealthBadge';
import type { EnrichedRepo } from '../../types/github';

export interface RepoCardGridProps {
  repos: EnrichedRepo[];
  nowMs?: number;
}

export function RepoCardGrid({ repos, nowMs }: RepoCardGridProps) {
  return (
    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
      {repos.map((repo) => {
        const safeUrl = sanitizeExternalUrl(repo.html_url);
        const topics = (repo.topics ?? []).slice(0, 3);
        const licenseLabel =
          repo.license?.spdx_id && repo.license.spdx_id !== 'NOASSERTION'
            ? repo.license.spdx_id
            : repo.license?.name ?? null;

        return (
          <article
            key={repo.id}
            className="flex h-full flex-col justify-between rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-4 transition hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]/60"
          >
            <div>
              {/* Header */}
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  {safeUrl ? (
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex max-w-full items-center gap-1 text-sm font-semibold text-[var(--accent)] hover:underline"
                    >
                      <span className="truncate">{repo.name}</span>
                      <ExternalLink className="h-3 w-3 shrink-0 opacity-70" aria-hidden="true" />
                    </a>
                  ) : (
                    <h3 className="truncate text-sm font-semibold text-[var(--text-primary)]">
                      {repo.name}
                    </h3>
                  )}

                  <div className="mt-1 flex flex-wrap items-center gap-1">
                    {repo.fork ? (
                      <span className="inline-flex items-center gap-0.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-secondary)]">
                        <GitFork className="h-2.5 w-2.5" aria-hidden="true" />
                        Fork
                      </span>
                    ) : null}
                    {repo.archived ? (
                      <span className="inline-flex items-center gap-0.5 rounded-full border border-[color-mix(in_srgb,var(--status-demo)_40%,transparent)] bg-[var(--status-demo-soft)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--status-demo-text)]">
                        <Archive className="h-2.5 w-2.5" aria-hidden="true" />
                        Archived
                      </span>
                    ) : null}
                    {licenseLabel ? (
                      <span className="inline-flex items-center gap-0.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 text-[10px] text-[var(--text-muted)]">
                        <Scale className="h-2.5 w-2.5" aria-hidden="true" />
                        {licenseLabel}
                      </span>
                    ) : null}
                  </div>
                </div>

                <HealthBadge
                  score={repo.health.score}
                  grade={repo.health.grade}
                  title={repo.health.reasons.join(' · ')}
                />
              </div>

              {/* Description */}
              {repo.description ? (
                <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {repo.description}
                </p>
              ) : (
                <p className="mt-2.5 text-xs italic text-[var(--text-muted)]">
                  No description provided
                </p>
              )}

              {/* Topics */}
              {topics.length > 0 ? (
                <div className="mt-2.5 flex flex-wrap gap-1">
                  {topics.map((topic) => (
                    <span
                      key={topic}
                      className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-medium text-[var(--accent)]"
                    >
                      {topic}
                    </span>
                  ))}
                </div>
              ) : null}
            </div>

            {/* Footer Stats */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3 text-[11px] text-[var(--text-secondary)]">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: getLanguageColor(repo.language) }}
                    aria-hidden="true"
                  />
                  {repo.primaryLanguage}
                </span>
                <span className="inline-flex items-center gap-1 font-mono-data tabular-nums text-[var(--text-primary)]">
                  <Star className="h-3 w-3 text-[var(--status-demo)]" aria-hidden="true" />
                  {formatCompactNumber(repo.stargazers_count)}
                </span>
                <span className="inline-flex items-center gap-1 font-mono-data tabular-nums">
                  <GitFork className="h-3 w-3" aria-hidden="true" />
                  {formatCompactNumber(repo.forks_count)}
                </span>
                <span
                  className="inline-flex items-center gap-1 font-mono-data tabular-nums"
                  title="Includes open issues and pull requests"
                >
                  <CircleDot className="h-3 w-3 text-[var(--text-muted)]" aria-hidden="true" />
                  {formatCompactNumber(repo.open_issues_count)}
                </span>
              </div>

              <span className="inline-flex items-center gap-1 font-mono-data text-[10px] text-[var(--text-muted)] tabular-nums">
                <Clock className="h-3 w-3" aria-hidden="true" />
                {formatRelativeTime(repo.pushed_at, nowMs)}
              </span>
            </div>
          </article>
        );
      })}
    </div>
  );
}
