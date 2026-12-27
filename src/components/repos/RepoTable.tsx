import {
  Archive,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CircleDot,
  ExternalLink,
  GitFork,
  Scale,
  Star,
} from 'lucide-react';
import { getLanguageColor } from '../../lib/analytics';
import { formatCompactNumber, formatRelativeTime } from '../../lib/format';
import { sanitizeExternalUrl } from '../../lib/url';
import { HealthBadge } from '../health/HealthBadge';
import type { EnrichedRepo, RepoSortKey, SortDirection } from '../../types/github';

export interface RepoTableProps {
  repos: EnrichedRepo[];
  sortKey: RepoSortKey;
  sortDirection: SortDirection;
  onSort: (key: RepoSortKey) => void;
  nowMs?: number;
}

function SortIcon({
  column,
  activeKey,
  direction,
}: {
  column: RepoSortKey;
  activeKey: RepoSortKey;
  direction: SortDirection;
}) {
  if (column !== activeKey) {
    return <ArrowUpDown className="h-3 w-3 opacity-45" aria-hidden="true" />;
  }
  return direction === 'asc' ? (
    <ArrowUp className="h-3 w-3 text-[var(--accent)]" aria-hidden="true" />
  ) : (
    <ArrowDown className="h-3 w-3 text-[var(--accent)]" aria-hidden="true" />
  );
}

function ariaSortFor(
  column: RepoSortKey,
  activeKey: RepoSortKey,
  direction: SortDirection,
): 'ascending' | 'descending' | 'none' {
  if (column !== activeKey) return 'none';
  return direction === 'asc' ? 'ascending' : 'descending';
}

export function RepoTable({
  repos,
  sortKey,
  sortDirection,
  onSort,
  nowMs,
}: RepoTableProps) {
  return (
    <div className="overflow-x-auto rounded-[var(--radius-md)] border border-[var(--border-subtle)]">
      <table className="w-full min-w-[640px] border-collapse text-left text-xs">
        <thead className="bg-[var(--bg-inset)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          <tr>
            <th scope="col" aria-sort={ariaSortFor('name', sortKey, sortDirection)} className="px-4 py-3">
              <button
                type="button"
                onClick={() => onSort('name')}
                className="inline-flex cursor-pointer items-center gap-1 hover:text-[var(--text-primary)]"
              >
                Repository
                <SortIcon column="name" activeKey={sortKey} direction={sortDirection} />
              </button>
            </th>
            <th scope="col" className="px-3 py-3">
              Language
            </th>
            <th
              scope="col"
              aria-sort={ariaSortFor('stars', sortKey, sortDirection)}
              className="px-3 py-3 text-right"
            >
              <button
                type="button"
                onClick={() => onSort('stars')}
                className="inline-flex cursor-pointer items-center gap-1 hover:text-[var(--text-primary)]"
              >
                Stars
                <SortIcon column="stars" activeKey={sortKey} direction={sortDirection} />
              </button>
            </th>
            <th
              scope="col"
              aria-sort={ariaSortFor('forks', sortKey, sortDirection)}
              className="px-3 py-3 text-right"
            >
              <button
                type="button"
                onClick={() => onSort('forks')}
                className="inline-flex cursor-pointer items-center gap-1 hover:text-[var(--text-primary)]"
              >
                Forks
                <SortIcon column="forks" activeKey={sortKey} direction={sortDirection} />
              </button>
            </th>
            <th
              scope="col"
              className="hidden px-3 py-3 text-right lg:table-cell"
              title="GitHub's open_issues_count includes open pull requests"
            >
              <span className="inline-flex items-center gap-1">
                Issues*
              </span>
            </th>
            <th
              scope="col"
              aria-sort={ariaSortFor('updated', sortKey, sortDirection)}
              className="px-3 py-3 text-right"
            >
              <button
                type="button"
                onClick={() => onSort('updated')}
                className="inline-flex cursor-pointer items-center gap-1 hover:text-[var(--text-primary)]"
              >
                Last Push
                <SortIcon column="updated" activeKey={sortKey} direction={sortDirection} />
              </button>
            </th>
            <th
              scope="col"
              aria-sort={ariaSortFor('health', sortKey, sortDirection)}
              className="px-4 py-3 text-right"
            >
              <button
                type="button"
                onClick={() => onSort('health')}
                className="inline-flex cursor-pointer items-center gap-1 hover:text-[var(--text-primary)]"
              >
                Health
                <SortIcon column="health" activeKey={sortKey} direction={sortDirection} />
              </button>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--border-subtle)] bg-[var(--bg-surface)]">
          {repos.map((repo) => {
            const safeUrl = sanitizeExternalUrl(repo.html_url);
            const topics = (repo.topics ?? []).slice(0, 3);
            const licenseLabel =
              repo.license?.spdx_id && repo.license.spdx_id !== 'NOASSERTION'
                ? repo.license.spdx_id
                : repo.license?.name ?? null;

            return (
              <tr
                key={repo.id}
                className="transition hover:bg-[var(--bg-hover)]/50"
              >
                <td className="max-w-[340px] px-4 py-3.5 align-top">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {safeUrl ? (
                      <a
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-[var(--accent)] hover:underline"
                      >
                        <span>{repo.name}</span>
                        <ExternalLink className="h-3 w-3 shrink-0 opacity-70" aria-hidden="true" />
                      </a>
                    ) : (
                      <span className="font-semibold text-[var(--text-primary)]">
                        {repo.name}
                      </span>
                    )}

                    {repo.fork ? (
                      <span className="inline-flex items-center gap-0.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-secondary)]">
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
                      <span className="inline-flex items-center gap-0.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-1.5 py-0.5 text-[10px] text-[var(--text-muted)]">
                        <Scale className="h-2.5 w-2.5" aria-hidden="true" />
                        {licenseLabel}
                      </span>
                    ) : null}
                  </div>

                  {repo.description ? (
                    <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                      {repo.description}
                    </p>
                  ) : (
                    <p className="mt-1 text-[11px] italic text-[var(--text-muted)]">
                      No description provided
                    </p>
                  )}

                  {topics.length > 0 ? (
                    <div className="mt-1.5 flex flex-wrap gap-1">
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
                </td>

                <td className="px-3 py-3.5 align-top whitespace-nowrap">
                  <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: getLanguageColor(repo.language) }}
                      aria-hidden="true"
                    />
                    {repo.primaryLanguage}
                  </span>
                </td>

                <td className="px-3 py-3.5 text-right align-top font-mono-data text-[var(--text-primary)] tabular-nums whitespace-nowrap">
                  <span className="inline-flex items-center justify-end gap-1">
                    <Star className="h-3 w-3 text-[var(--status-demo)]" aria-hidden="true" />
                    {formatCompactNumber(repo.stargazers_count)}
                  </span>
                </td>

                <td className="px-3 py-3.5 text-right align-top font-mono-data text-[var(--text-secondary)] tabular-nums whitespace-nowrap">
                  <span className="inline-flex items-center justify-end gap-1">
                    <GitFork className="h-3 w-3" aria-hidden="true" />
                    {formatCompactNumber(repo.forks_count)}
                  </span>
                </td>

                <td
                  className="hidden px-3 py-3.5 text-right align-top font-mono-data text-[var(--text-secondary)] tabular-nums whitespace-nowrap lg:table-cell"
                  title="Includes open issues and pull requests"
                >
                  <span className="inline-flex items-center justify-end gap-1">
                    <CircleDot className="h-3 w-3 text-[var(--text-muted)]" aria-hidden="true" />
                    {formatCompactNumber(repo.open_issues_count)}
                  </span>
                </td>

                <td className="px-3 py-3.5 text-right align-top font-mono-data text-[var(--text-secondary)] tabular-nums whitespace-nowrap">
                  {formatRelativeTime(repo.pushed_at, nowMs)}
                </td>

                <td className="px-4 py-3.5 text-right align-top whitespace-nowrap">
                  <HealthBadge
                    score={repo.health.score}
                    grade={repo.health.grade}
                    title={repo.health.reasons.join(' · ')}
                  />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
