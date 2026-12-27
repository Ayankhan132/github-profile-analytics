import { Code2, FolderGit2, GitFork, ShieldCheck, Star } from 'lucide-react';
import { formatCompactNumber } from '../../lib/format';
import { HealthBadge } from '../health/HealthBadge';
import type { KpiMetrics } from '../../types/github';

export interface KpiGridProps {
  kpis: KpiMetrics;
}

export function KpiGrid({ kpis }: KpiGridProps) {
  return (
    <section
      aria-label="Key profile metrics"
      className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-5"
    >
      {/* Total Stars */}
      <article className="dp-surface flex flex-col justify-between p-4 hover:-translate-y-0.5 hover:border-[var(--border-strong)] hover:shadow-[var(--shadow-md)]">
        <div className="flex items-center justify-between gap-2 text-xs font-medium text-[var(--text-secondary)]">
          <span>Total Stars</span>
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--status-demo-soft)]">
            <Star className="h-3.5 w-3.5 text-[var(--status-demo)]" aria-hidden="true" />
          </span>
        </div>
        <p className="mt-2 font-mono-data text-2xl font-bold tracking-tight text-[var(--text-primary)] tabular-nums">
          {formatCompactNumber(kpis.totalStars)}
        </p>
        <p className="mt-1 text-[11px] text-[var(--text-muted)] tabular-nums">
          Avg {formatCompactNumber(kpis.avgStarsPerOriginal)} / original repo
        </p>
      </article>

      {/* Total Forks */}
      <article className="dp-surface flex flex-col justify-between p-4 hover:-translate-y-0.5 hover:border-[var(--border-strong)] hover:shadow-[var(--shadow-md)]">
        <div className="flex items-center justify-between gap-2 text-xs font-medium text-[var(--text-secondary)]">
          <span>Total Forks</span>
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)]">
            <GitFork className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
          </span>
        </div>
        <p className="mt-2 font-mono-data text-2xl font-bold tracking-tight text-[var(--text-primary)] tabular-nums">
          {formatCompactNumber(kpis.totalForks)}
        </p>
        <p className="mt-1 text-[11px] text-[var(--text-muted)] tabular-nums">
          {kpis.forkToStarRatio.toFixed(2)} fork/star ratio
        </p>
      </article>

      {/* Original Repos */}
      <article className="dp-surface flex flex-col justify-between p-4 hover:-translate-y-0.5 hover:border-[var(--border-strong)] hover:shadow-[var(--shadow-md)]">
        <div className="flex items-center justify-between gap-2 text-xs font-medium text-[var(--text-secondary)]">
          <span>Original Repos</span>
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--status-live-soft)]">
            <FolderGit2 className="h-3.5 w-3.5 text-[var(--status-live)]" aria-hidden="true" />
          </span>
        </div>
        <p className="mt-2 font-mono-data text-2xl font-bold tracking-tight text-[var(--text-primary)] tabular-nums">
          {formatCompactNumber(kpis.originalRepoCount)}
        </p>
        <p className="mt-1 text-[11px] text-[var(--text-muted)] tabular-nums">
          of {kpis.totalRepoCount} fetched · {kpis.forkedRepoCount} forked
        </p>
      </article>

      {/* Avg Health Score */}
      <article className="dp-surface flex flex-col justify-between p-4 hover:-translate-y-0.5 hover:border-[var(--border-strong)] hover:shadow-[var(--shadow-md)]">
        <div className="flex items-center justify-between gap-2 text-xs font-medium text-[var(--text-secondary)]">
          <span>Avg Health Score</span>
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--status-live-soft)]">
            <ShieldCheck className="h-3.5 w-3.5 text-[var(--grade-a)]" aria-hidden="true" />
          </span>
        </div>
        <div className="mt-2 flex items-center gap-2">
          <p className="font-mono-data text-2xl font-bold tracking-tight text-[var(--text-primary)] tabular-nums">
            {kpis.avgHealthScore}
          </p>
          <span className="text-xs text-[var(--text-muted)]">/100</span>
          <HealthBadge score={kpis.avgHealthScore} grade={kpis.avgHealthGrade} />
        </div>
        <p className="mt-1 text-[11px] text-[var(--text-muted)]">
          Across original repositories
        </p>
      </article>

      {/* Top Language */}
      <article className="dp-surface col-span-2 flex flex-col justify-between p-4 hover:-translate-y-0.5 hover:border-[var(--border-strong)] hover:shadow-[var(--shadow-md)] md:col-span-1">
        <div className="flex items-center justify-between gap-2 text-xs font-medium text-[var(--text-secondary)]">
          <span>Top Language</span>
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)]">
            <Code2 className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
          </span>
        </div>
        {kpis.topLanguage ? (
          <>
            <div className="mt-2 flex items-center gap-2 min-w-0">
              <span
                className="h-3 w-3 shrink-0 rounded-full ring-2 ring-[var(--border-subtle)]"
                style={{ backgroundColor: kpis.topLanguage.color }}
                aria-hidden="true"
              />
              <p className="truncate text-xl font-bold tracking-tight text-[var(--text-primary)]">
                {kpis.topLanguage.language}
              </p>
            </div>
            <p className="mt-1 text-[11px] text-[var(--text-muted)] tabular-nums">
              {kpis.topLanguage.percentage}% share · {kpis.topLanguage.repoCount}{' '}
              {kpis.topLanguage.repoCount === 1 ? 'repo' : 'repos'}
            </p>
          </>
        ) : (
          <>
            <p className="mt-2 text-xl font-bold text-[var(--text-muted)]">None</p>
            <p className="mt-1 text-[11px] text-[var(--text-muted)]">
              No primary languages detected
            </p>
          </>
        )}
      </article>
    </section>
  );
}
