import { useState } from 'react';
import { BarChart3, Code2, PieChart as PieChartIcon } from 'lucide-react';
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatCompactNumber } from '../../lib/format';
import { EmptyState } from '../feedback/EmptyState';
import type { LanguageMode, LanguageStat } from '../../types/github';

export interface LanguageChartProps {
  languages: LanguageStat[];
  languageMode: LanguageMode;
  onLanguageModeChange: (mode: LanguageMode) => void;
  includeForks: boolean;
  onIncludeForksChange: (include: boolean) => void;
  activeLanguageFilter: string;
  onSelectLanguage: (language: string) => void;
}

type ChartView = 'donut' | 'bar';

interface TooltipPayloadItem {
  payload: LanguageStat;
}

function LanguageTooltip({
  active,
  payload,
  mode,
}: {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  mode: LanguageMode;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0]?.payload;
  if (!item) return null;

  return (
    <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs shadow-[var(--shadow-md)]">
      <div className="flex items-center gap-2 font-semibold text-[var(--text-primary)]">
        <span
          className="h-2.5 w-2.5 rounded-full"
          style={{ backgroundColor: item.color }}
        />
        <span>{item.language}</span>
      </div>
      <div className="mt-1 space-y-0.5 font-mono-data text-[11px] text-[var(--text-secondary)] tabular-nums">
        <p>Share: {item.percentage}%</p>
        <p>
          Repos: {item.repoCount} ({formatCompactNumber(item.totalStars)} stars)
        </p>
        {mode === 'size' ? (
          <p>Size: {formatCompactNumber(item.totalSizeKb)} KB (approx.)</p>
        ) : null}
      </div>
    </div>
  );
}

export function LanguageChart({
  languages,
  languageMode,
  onLanguageModeChange,
  includeForks,
  onIncludeForksChange,
  activeLanguageFilter,
  onSelectLanguage,
}: LanguageChartProps) {
  const [chartView, setChartView] = useState<ChartView>('donut');

  const handleLegendClick = (language: string) => {
    if (language === 'Other') return;
    if (activeLanguageFilter.toLowerCase() === language.toLowerCase()) {
      onSelectLanguage('all');
    } else {
      onSelectLanguage(language);
    }
  };

  return (
    <section
      aria-labelledby="languages-chart-heading"
      className="dp-surface flex h-full flex-col p-5"
    >
      <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2
            id="languages-chart-heading"
            className="flex items-center gap-2 text-base font-semibold text-[var(--text-primary)]"
          >
            <Code2 className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
            Language Breakdown
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            {languageMode === 'size'
              ? 'Weighted by repository size (approx. KB)'
              : 'Share of primary languages across repositories'}
          </p>
        </div>

        {/* View Toggle */}
        <div
          className="inline-flex items-center rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-0.5"
          role="group"
          aria-label="Language chart display style"
        >
          <button
            type="button"
            onClick={() => setChartView('donut')}
            aria-pressed={chartView === 'donut'}
            title="Donut chart"
            className={`inline-flex cursor-pointer items-center gap-1 rounded-[5px] px-2 py-1 text-[11px] font-medium transition ${
              chartView === 'donut'
                ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-sm'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            <PieChartIcon className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="sr-only sm:not-sr-only">Donut</span>
          </button>
          <button
            type="button"
            onClick={() => setChartView('bar')}
            aria-pressed={chartView === 'bar'}
            title="Bar chart"
            className={`inline-flex cursor-pointer items-center gap-1 rounded-[5px] px-2 py-1 text-[11px] font-medium transition ${
              chartView === 'bar'
                ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-sm'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="sr-only sm:not-sr-only">Bar</span>
          </button>
        </div>
      </div>

      {/* Mode & Fork Controls */}
      <div className="mb-4 flex flex-wrap items-center gap-2 text-[11px]">
        <div
          className="inline-flex rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-0.5"
          role="group"
          aria-label="Language weighting metric"
        >
          <button
            type="button"
            onClick={() => onLanguageModeChange('count')}
            aria-pressed={languageMode === 'count'}
            className={`cursor-pointer rounded-[5px] px-2.5 py-1 font-medium transition ${
              languageMode === 'count'
                ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            By Repos
          </button>
          <button
            type="button"
            onClick={() => onLanguageModeChange('size')}
            aria-pressed={languageMode === 'size'}
            className={`cursor-pointer rounded-[5px] px-2.5 py-1 font-medium transition ${
              languageMode === 'size'
                ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Size-Weighted (approx.)
          </button>
        </div>

        <button
          type="button"
          onClick={() => onIncludeForksChange(!includeForks)}
          aria-pressed={includeForks}
          className={`cursor-pointer rounded-[var(--radius-sm)] border px-2.5 py-1 font-medium transition ${
            includeForks
              ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]'
              : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          {includeForks ? 'Including Forks' : 'Original Only'}
        </button>
      </div>

      {languages.length === 0 ? (
        <div className="flex flex-1 items-center justify-center">
          <EmptyState
            compact
            icon={<Code2 className="h-5 w-5" aria-hidden="true" />}
            title="No primary languages detected"
            description="These repositories do not have a detected primary language yet (or all matching repos are forked/archived)."
          />
        </div>
      ) : (
        <div className="flex flex-1 flex-col gap-4 sm:flex-row sm:items-center">
          {/* Chart Area */}
          <div className="h-[220px] w-full min-w-0 sm:flex-1">
            <ResponsiveContainer width="100%" height="100%">
              {chartView === 'donut' ? (
                <PieChart>
                  <Pie
                    data={languages}
                    dataKey="percentage"
                    nameKey="language"
                    cx="50%"
                    cy="50%"
                    innerRadius={56}
                    outerRadius={86}
                    paddingAngle={2}
                    stroke="var(--bg-surface)"
                    strokeWidth={2}
                    onClick={(_data, index) => {
                      const entry = languages[index];
                      if (entry?.language) handleLegendClick(entry.language);
                    }}
                    className="cursor-pointer outline-none"
                  >
                    {languages.map((entry) => (
                      <Cell
                        key={entry.language}
                        fill={entry.color}
                        opacity={
                          activeLanguageFilter === 'all' ||
                          activeLanguageFilter.toLowerCase() ===
                            entry.language.toLowerCase()
                            ? 1
                            : 0.35
                        }
                      />
                    ))}
                  </Pie>
                  <Tooltip content={<LanguageTooltip mode={languageMode} />} />
                </PieChart>
              ) : (
                <BarChart
                  data={languages}
                  layout="vertical"
                  margin={{ top: 4, right: 16, left: 4, bottom: 4 }}
                >
                  <XAxis
                    type="number"
                    domain={[0, 100]}
                    tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                    tickFormatter={(v: number) => `${v}%`}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="language"
                    width={84}
                    tick={{ fill: 'var(--text-secondary)', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: 'var(--bg-hover)', opacity: 0.35 }}
                    content={<LanguageTooltip mode={languageMode} />}
                  />
                  <Bar
                    dataKey="percentage"
                    radius={[0, 6, 6, 0]}
                    onClick={(entry: unknown) => {
                      const stat = entry as Partial<LanguageStat>;
                      if (stat.language) handleLegendClick(stat.language);
                    }}
                    className="cursor-pointer"
                  >
                    {languages.map((entry) => (
                      <Cell key={entry.language} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>

          {/* Interactive Cross-Filter Legend */}
          <div className="w-full shrink-0 space-y-1.5 sm:w-48">
            <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Click to filter repos
            </p>
            {languages.map((lang) => {
              const isSelected =
                activeLanguageFilter.toLowerCase() === lang.language.toLowerCase();
              const isOther = lang.language === 'Other';
              return (
                <button
                  key={lang.language}
                  type="button"
                  disabled={isOther}
                  onClick={() => handleLegendClick(lang.language)}
                  aria-pressed={isSelected}
                  className={`flex w-full items-center justify-between gap-2 rounded-[var(--radius-sm)] px-2 py-1 text-left text-xs transition ${
                    isOther
                      ? 'cursor-default opacity-80'
                      : 'cursor-pointer hover:bg-[var(--bg-hover)]'
                  } ${
                    isSelected
                      ? 'bg-[var(--accent-soft)] ring-1 ring-[var(--accent-border)]'
                      : ''
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: lang.color }}
                      aria-hidden="true"
                    />
                    <span className="truncate font-medium text-[var(--text-primary)]">
                      {lang.language}
                    </span>
                  </span>
                  <span className="shrink-0 font-mono-data text-[11px] text-[var(--text-secondary)] tabular-nums">
                    {lang.percentage}%
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
