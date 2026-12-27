import { CheckCircle2, Lightbulb, ShieldCheck } from 'lucide-react';
import type { ProfileHealthSummary } from '../../types/github';
import { getGradeColorVar } from './healthGradeStyles';

export interface HealthSummaryPanelProps {
  health: ProfileHealthSummary;
  accountType: 'User' | 'Organization';
}

export function HealthSummaryPanel({
  health,
  accountType,
}: HealthSummaryPanelProps) {
  const gradeColor = getGradeColorVar(health.grade);
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.max(0, Math.min(100, health.overallScore)) / 100;
  const dashOffset = circumference * (1 - progress);

  return (
    <section
      aria-labelledby="health-summary-heading"
      className="dp-surface flex h-full flex-col p-5"
    >
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2
            id="health-summary-heading"
            className="flex items-center gap-2 text-base font-semibold text-[var(--text-primary)]"
          >
            <ShieldCheck
              className="h-4 w-4 text-[var(--accent)]"
              aria-hidden="true"
            />
            Profile Health Summary
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            Weighted 5-pillar score tuned for {accountType.toLowerCase()} accounts
          </p>
        </div>
      </div>

      {/* Ring + Verdict */}
      <div className="mb-5 flex flex-col items-center gap-4 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-4 sm:flex-row">
        <div className="relative h-24 w-24 shrink-0">
          <svg
            viewBox="0 0 120 120"
            className="h-full w-full -rotate-90"
            role="img"
            aria-label={`Profile health score ${health.overallScore} out of 100, grade ${health.grade}`}
          >
            <circle
              cx="60"
              cy="60"
              r={radius}
              fill="none"
              stroke="var(--border-subtle)"
              strokeWidth="7"
            />
            <circle
              cx="60"
              cy="60"
              r={radius}
              fill="none"
              stroke={gradeColor}
              strokeWidth="7"
              strokeLinecap="butt"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              style={{ transition: 'stroke-dashoffset 0.5s ease-out' }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-mono-data text-2xl font-semibold leading-none text-[var(--text-primary)] tabular-nums">
              {health.overallScore}
            </span>
            <span
              className="mt-1 font-mono-data text-[10px] font-semibold uppercase tracking-wider"
              style={{ color: gradeColor }}
            >
              GRADE {health.grade}
            </span>
          </div>
        </div>

        <div className="min-w-0 text-center sm:text-left">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Overall Assessment
          </p>
          <p className="mt-1 text-sm leading-relaxed text-[var(--text-primary)]">
            {health.verdict}
          </p>
        </div>
      </div>

      {/* 5 Weighted Dimension Progress Bars */}
      <div className="space-y-3.5">
        {health.dimensions.map((dim) => {
          const barColor =
            dim.score >= 80
              ? 'var(--grade-a-plus)'
              : dim.score >= 60
                ? 'var(--accent)'
                : dim.score >= 40
                  ? 'var(--grade-c)'
                  : 'var(--grade-f)';
          return (
            <div key={dim.id} title={dim.description}>
              <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                <span className="font-medium text-[var(--text-primary)]">
                  {dim.label}
                </span>
                <span className="font-mono-data text-[var(--text-secondary)] tabular-nums">
                  {dim.points}/{dim.maxPoints}
                </span>
              </div>
              <div
                className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-hover)]"
                role="progressbar"
                aria-valuenow={dim.points}
                aria-valuemin={0}
                aria-valuemax={dim.maxPoints}
                aria-label={`${dim.label}: ${dim.points} of ${dim.maxPoints} points`}
              >
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${Math.max(2, dim.score)}%`,
                    backgroundColor: barColor,
                  }}
                />
              </div>
              <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                {dim.description}
              </p>
            </div>
          );
        })}
      </div>

      {/* Actionable Checklist */}
      <div className="mt-5 border-t border-[var(--border-subtle)] pt-4">
        <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
          <Lightbulb className="h-3.5 w-3.5 text-[var(--status-demo)]" aria-hidden="true" />
          Actionable Improvements
        </h3>
        <ul className="space-y-2">
          {health.tips.map((tip) => (
            <li
              key={tip}
              className="flex items-start gap-2 text-xs leading-relaxed text-[var(--text-secondary)]"
            >
              <CheckCircle2
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent)]"
                aria-hidden="true"
              />
              <span>{tip}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
