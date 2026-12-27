import { useState } from 'react';
import { ExternalLink, Trophy } from 'lucide-react';
import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatCompactNumber } from '../../lib/format';
import { getLanguageColor } from '../../lib/analytics';
import { sanitizeExternalUrl } from '../../lib/url';
import { EmptyState } from '../feedback/EmptyState';
import type { EnrichedRepo, VelocityStat } from '../../types/github';

export interface TopReposChartProps {
  topByStars: EnrichedRepo[];
  topByForks: EnrichedRepo[];
  topByVelocity: VelocityStat[];
}

type MetricMode = 'stars' | 'forks' | 'velocity';

interface ChartRow {
  name: string;
  shortName: string;
  value: number;
  stars: number;
  forks: number;
  starsPerMonth: number;
  language: string;
  color: string;
  url: string | null;
}

function RepoTooltip({
  active,
  payload,
  mode,
}: {
  active?: boolean;
  payload?: Array<{ payload: ChartRow }>;
  mode: MetricMode;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0]?.payload;
  if (!row) return null;

  return (
    <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs shadow-[var(--shadow-md)]">
      <p className="font-semibold text-[var(--text-primary)]">{row.name}</p>
      <div className="mt-1 space-y-0.5 font-mono-data text-[11px] text-[var(--text-secondary)] tabular-nums">
        <p className="flex items-center gap-1.5">
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: row.color }}
          />
          {row.language}
        </p>
        <p>Stars: {formatCompactNumber(row.stars)}</p>
        <p>Forks: {formatCompactNumber(row.forks)}</p>
        {mode === 'velocity' ? (
          <p className="text-[var(--accent)]">Velocity: {row.starsPerMonth}/mo</p>
        ) : null}
      </div>
    </div>
  );
}

function shorten(name: string, max = 18): string {
  return name.length > max ? `${name.slice(0, max - 1)}…` : name;
}

export function TopReposChart({
  topByStars,
  topByForks,
  topByVelocity,
}: TopReposChartProps) {
  const [mode, setMode] = useState<MetricMode>('stars');

  const rows: ChartRow[] =
    mode === 'velocity'
      ? topByVelocity.slice(0, 6).map((v) => ({
          name: v.name,
          shortName: shorten(v.name),
          value: v.starsPerMonth,
          stars: v.stars,
          forks: v.forks,
          starsPerMonth: v.starsPerMonth,
          language: v.language,
          color: v.languageColor,
          url: sanitizeExternalUrl(v.htmlUrl),
        }))
      : (mode === 'stars' ? topByStars : topByForks).slice(0, 6).map((r) => ({
          name: r.name,
          shortName: shorten(r.name),
          value: mode === 'stars' ? r.stargazers_count : r.forks_count,
          stars: r.stargazers_count,
          forks: r.forks_count,
          starsPerMonth: r.starsPerMonth,
          language: r.primaryLanguage,
          color: getLanguageColor(r.language),
          url: sanitizeExternalUrl(r.html_url),
        }));

  return (
    <section
      aria-labelledby="top-repos-chart-heading"
      className="dp-surface flex h-full flex-col p-5"
    >
      <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2
            id="top-repos-chart-heading"
            className="flex items-center gap-2 text-base font-semibold text-[var(--text-primary)]"
          >
            <Trophy className="h-4 w-4 text-[var(--status-demo)]" aria-hidden="true" />
            Top Repositories
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            {mode === 'stars'
              ? 'Highest starred original repositories'
              : mode === 'forks'
                ? 'Most forked original repositories'
                : 'Average stars earned per month since creation'}
          </p>
        </div>

        <div
          className="inline-flex rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-0.5 text-[11px]"
          role="group"
          aria-label="Top repositories ranking metric"
        >
          {(['stars', 'forks', 'velocity'] as const).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setMode(key)}
              aria-pressed={mode === key}
              className={`cursor-pointer rounded-[5px] px-2.5 py-1 font-medium capitalize transition ${
                mode === key
                  ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {key === 'velocity' ? 'Velocity' : key}
            </button>
          ))}
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="flex flex-1 items-center justify-center">
          <EmptyState
            compact
            icon={<Trophy className="h-5 w-5" aria-hidden="true" />}
            title="No original repositories yet"
            description="Forked repositories are excluded from top-repo rankings to highlight original work."
          />
        </div>
      ) : (
        <>
          <div className="h-[220px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={rows}
                layout="vertical"
                margin={{ top: 4, right: 20, left: 4, bottom: 4 }}
              >
                <XAxis
                  type="number"
                  tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                  tickFormatter={(v: number) =>
                    mode === 'velocity' ? `${v}` : formatCompactNumber(v)
                  }
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="shortName"
                  width={118}
                  tick={{ fill: 'var(--text-secondary)', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'var(--bg-hover)', opacity: 0.35 }}
                  content={<RepoTooltip mode={mode} />}
                />
                <Bar dataKey="value" radius={[0, 6, 6, 0]} maxBarSize={24}>
                  {rows.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5 border-t border-[var(--border-subtle)] pt-3">
            {rows.slice(0, 4).map((row) =>
              row.url ? (
                <a
                  key={row.name}
                  href={row.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-secondary)] transition hover:border-[var(--accent-border)] hover:text-[var(--accent)] hover:no-underline"
                >
                  <span className="truncate max-w-[120px]">{row.name}</span>
                  <ExternalLink className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                </a>
              ) : null,
            )}
          </div>
        </>
      )}
    </section>
  );
}
