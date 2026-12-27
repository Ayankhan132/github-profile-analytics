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
      className="dp-surface grid grid-cols-2 divide-x divide-y divide-[var(--border-subtle)] overflow-hidden md:grid-cols-3 lg:grid-cols-5 lg:divide-y-0"
    >
      {/* Total Stars */}
      <article className="flex flex-col justify-between p-4 sm:p-5">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Total Stars
        </span>
        <p className="mt-2 font-mono-data text-2xl font-semibold tracking-tight text-[var(--text-primary)] tabular-nums">
          {formatCompactNumber(kpis.totalStars)}
        </p>
        <p className="mt-1 text-[11px] text-[var(--text-muted)] tabular-nums">
          Avg {formatCompactNumber(kpis.avgStarsPerOriginal)} / original repo
        </p>
      </article>

      {/* Total Forks */}
      <article className="flex flex-col justify-between p-4 sm:p-5">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Total Forks
        </span>
        <p className="mt-2 font-mono-data text-2xl font-semibold tracking-tight text-[var(--text-primary)] tabular-nums">
          {formatCompactNumber(kpis.totalForks)}
        </p>
        <p className="mt-1 text-[11px] text-[var(--text-muted)] tabular-nums">
          {kpis.forkToStarRatio.toFixed(2)} fork/star ratio
        </p>
      </article>

      {/* Original Repos */}
      <article className="flex flex-col justify-between p-4 sm:p-5">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Original Repos
        </span>
        <p className="mt-2 font-mono-data text-2xl font-semibold tracking-tight text-[var(--text-primary)] tabular-nums">
          {formatCompactNumber(kpis.originalRepoCount)}
        </p>
        <p className="mt-1 text-[11px] text-[var(--text-muted)] tabular-nums">
          of {kpis.totalRepoCount} fetched · {kpis.forkedRepoCount} forked
        </p>
      </article>

      {/* Avg Health Score */}
      <article className="flex flex-col justify-between p-4 sm:p-5">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Avg Health Score
        </span>
        <div className="mt-2 flex items-center gap-2">
          <p className="font-mono-data text-2xl font-semibold tracking-tight text-[var(--text-primary)] tabular-nums">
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
      <article className="col-span-2 flex flex-col justify-between p-4 sm:p-5 md:col-span-1">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Top Language
        </span>
        {kpis.topLanguage ? (
          <>
            <div className="mt-2 flex items-center gap-2 min-w-0">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-[2px]"
                style={{ backgroundColor: kpis.topLanguage.color }}
                aria-hidden="true"
              />
              <p className="truncate font-mono-data text-xl font-semibold tracking-tight text-[var(--text-primary)]">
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
            <p className="mt-2 text-xl font-semibold text-[var(--text-muted)]">None</p>
            <p className="mt-1 text-[11px] text-[var(--text-muted)]">
              No primary languages detected
            </p>
          </>
        )}
      </article>
    </section>
  );
}
