import { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileCode2,
  FileText,
  Link2,
  Printer,
  Share2,
  Star,
} from 'lucide-react';
import {
  buildJsonSummary,
  buildMarkdownSummary,
  buildShareSvg,
  formatCompactNumber,
} from '../../lib/format';
import { getGradeColorVar } from '../health/healthGradeStyles';
import type { DataSource, ProfileAnalytics, ThemeMode } from '../../types/github';

export interface ShareSummaryCardProps {
  analytics: ProfileAnalytics;
  source: DataSource;
  theme: ThemeMode;
  fetchedAt: number;
}

type CopyAction = 'markdown' | 'json' | 'url' | 'svg' | 'error';

function getInitials(name: string | null, login: string): string {
  const source = (name || login).trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2 && parts[0] && parts[1]) {
    return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function ShareSummaryCard({
  analytics,
  source,
  theme,
  fetchedAt,
}: ShareSummaryCardProps) {
  const [feedback, setFeedback] = useState<{ action: CopyAction; message: string } | null>(
    null,
  );
  const [failedAvatarUrl, setFailedAvatarUrl] = useState<string | null>(null);

  const { user, kpis, languages, health } = analytics;
  const imgFailed = failedAvatarUrl === user.avatar_url;
  const topThreeLangs = languages.slice(0, 3);
  const totalPct = topThreeLangs.reduce((s, l) => s + l.percentage, 0) || 1;
  const gradeColor = getGradeColorVar(health.grade);
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const dashOffset =
    circumference * (1 - Math.max(0, Math.min(100, health.overallScore)) / 100);

  const formattedDate = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(fetchedAt));

  const getShareUrl = () => {
    if (typeof window === 'undefined') return `https://github.com/${user.login}`;
    const url = new URL(window.location.href);
    url.searchParams.set('user', user.login);
    return url.toString();
  };

  const showTempFeedback = (action: CopyAction, message: string) => {
    setFeedback({ action, message });
    window.setTimeout(() => {
      setFeedback((prev) => (prev?.message === message ? null : prev));
    }, 2400);
  };

  const copyText = async (action: CopyAction, text: string, label: string) => {
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(text);
        showTempFeedback(action, `Copied ${label}!`);
      } else {
        throw new Error('Clipboard API unavailable');
      }
    } catch {
      showTempFeedback('error', `Could not copy ${label} automatically.`);
    }
  };

  const handleCopyMarkdown = () => {
    const md = buildMarkdownSummary(analytics, {
      shareUrl: getShareUrl(),
      source,
    });
    void copyText('markdown', md, 'Markdown');
  };

  const handleCopyJson = () => {
    const json = buildJsonSummary(analytics, {
      source,
      generatedAt: new Date(fetchedAt).toISOString(),
    });
    void copyText('json', json, 'JSON');
  };

  const handleCopyUrl = () => {
    void copyText('url', getShareUrl(), 'Share URL');
  };

  const handleDownloadSvg = () => {
    try {
      const svg = buildShareSvg(analytics, { theme, source });
      const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `devpulse-${user.login}.svg`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(url);
      showTempFeedback('svg', 'SVG downloaded!');
    } catch {
      showTempFeedback('error', 'SVG download failed.');
    }
  };

  const handlePrint = () => {
    document.body.classList.add('print-summary-only');
    window.print();
    window.setTimeout(() => {
      document.body.classList.remove('print-summary-only');
    }, 500);
  };

  return (
    <section
      id="share-summary-section"
      aria-labelledby="share-summary-heading"
      className="space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 no-print">
        <div>
          <h2
            id="share-summary-heading"
            className="flex items-center gap-2 text-base font-semibold text-[var(--text-primary)]"
          >
            <Share2 className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
            Shareable Profile Summary Card
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            Snapshot ready for your GitHub README, portfolio, or resume
          </p>
        </div>

        <span
          aria-live="polite"
          className={`text-xs font-medium transition ${
            feedback?.action === 'error'
              ? 'text-[var(--status-error-text)]'
              : 'text-[var(--status-live-text)]'
          }`}
        >
          {feedback?.message ?? ''}
        </span>
      </div>

      {/* Snapshot Card */}
      <div
        id="share-summary-card"
        className="overflow-hidden rounded-[var(--radius-xl)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-md)]"
      >
        {/* Top Accent Strip */}
        <div
          className="h-1.5 w-full"
          style={{
            background:
              'linear-gradient(90deg, var(--accent) 0%, var(--grade-a) 55%, var(--status-demo) 100%)',
          }}
        />

        <div className="p-5 sm:p-6">
          {/* Card Header */}
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              {!imgFailed && user.avatar_url ? (
                <img
                  src={user.avatar_url}
                  alt=""
                  onError={() => setFailedAvatarUrl(user.avatar_url)}
                  className="h-14 w-14 shrink-0 rounded-xl border border-[var(--border-subtle)] object-cover"
                />
              ) : (
                <div
                  aria-hidden="true"
                  className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] text-lg font-bold text-[var(--accent)]"
                >
                  {getInitials(user.name, user.login)}
                </div>
              )}
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="truncate text-xl font-bold tracking-tight text-[var(--text-primary)]">
                    {user.name || user.login}
                  </span>
                  <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    {source === 'demo' || source === 'demo-fallback'
                      ? 'Demo Snapshot'
                      : 'DevPulse Snapshot'}
                  </span>
                </div>
                <p className="font-mono-data text-xs text-[var(--accent)]">
                  @{user.login} · {user.type}
                </p>
                {user.bio ? (
                  <p className="mt-1 line-clamp-1 max-w-xl break-words [overflow-wrap:anywhere] text-xs text-[var(--text-secondary)]">
                    {user.bio}
                  </p>
                ) : null}
              </div>
            </div>

            {/* Health Ring */}
            <div className="flex items-center gap-3 shrink-0">
              <div className="relative h-20 w-20">
                <svg viewBox="0 0 96 96" className="h-full w-full -rotate-90" aria-hidden="true">
                  <circle
                    cx="48"
                    cy="48"
                    r={radius}
                    fill="none"
                    stroke="var(--bg-hover)"
                    strokeWidth="8"
                  />
                  <circle
                    cx="48"
                    cy="48"
                    r={radius}
                    fill="none"
                    stroke={gradeColor}
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={dashOffset}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-mono-data text-lg font-bold leading-none text-[var(--text-primary)] tabular-nums">
                    {health.overallScore}
                  </span>
                  <span
                    className="font-mono-data text-[10px] font-bold"
                    style={{ color: gradeColor }}
                  >
                    {health.grade}
                  </span>
                </div>
              </div>
              <div className="hidden text-xs sm:block">
                <p className="font-semibold text-[var(--text-primary)]">Profile Health</p>
                <p className="text-[var(--text-muted)]">Generated {formattedDate}</p>
              </div>
            </div>
          </div>

          {/* Top Stats Strip */}
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Total Stars
              </p>
              <p className="mt-1 font-mono-data text-xl font-bold text-[var(--text-primary)] tabular-nums">
                {formatCompactNumber(kpis.totalStars)}
              </p>
            </div>
            <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Total Forks
              </p>
              <p className="mt-1 font-mono-data text-xl font-bold text-[var(--text-primary)] tabular-nums">
                {formatCompactNumber(kpis.totalForks)}
              </p>
            </div>
            <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Original Repos
              </p>
              <p className="mt-1 font-mono-data text-xl font-bold text-[var(--text-primary)] tabular-nums">
                {formatCompactNumber(kpis.originalRepoCount)}
              </p>
            </div>
            <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Followers
              </p>
              <p className="mt-1 font-mono-data text-xl font-bold text-[var(--text-primary)] tabular-nums">
                {formatCompactNumber(user.followers)}
              </p>
            </div>
          </div>

          {/* Top 3 Languages Bar + Standout Repo */}
          <div className="mt-5 flex flex-col gap-4 border-t border-[var(--border-subtle)] pt-4 md:flex-row md:items-center md:justify-between">
            <div className="flex-1 min-w-0">
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Top 3 Languages
              </p>
              {topThreeLangs.length > 0 ? (
                <>
                  <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-hover)]">
                    {topThreeLangs.map((lang) => (
                      <div
                        key={lang.language}
                        style={{
                          width: `${(lang.percentage / totalPct) * 100}%`,
                          backgroundColor: lang.color,
                        }}
                        title={`${lang.language}: ${lang.percentage}%`}
                      />
                    ))}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
                    {topThreeLangs.map((lang) => (
                      <span
                        key={lang.language}
                        className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]"
                      >
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: lang.color }}
                        />
                        <span className="font-medium text-[var(--text-primary)]">
                          {lang.language}
                        </span>
                        <span className="font-mono-data text-[11px] tabular-nums">
                          {lang.percentage}%
                        </span>
                      </span>
                    ))}
                  </div>
                </>
              ) : (
                <p className="text-xs text-[var(--text-muted)]">No primary languages detected</p>
              )}
            </div>

            {kpis.mostStarredRepo ? (
              <div className="min-w-0 max-w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3.5 py-2.5 text-xs md:max-w-[260px] md:shrink-0">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Standout Repository
                </p>
                <p className="mt-0.5 flex min-w-0 items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                  <span className="min-w-0 truncate">{kpis.mostStarredRepo.name}</span>
                  <span className="inline-flex shrink-0 items-center gap-0.5 font-mono-data text-[var(--status-demo-text)] tabular-nums">
                    <Star className="h-3 w-3" aria-hidden="true" />
                    {formatCompactNumber(kpis.mostStarredRepo.stargazers_count)}
                  </span>
                </p>
              </div>
            ) : null}
          </div>

          {/* Action Bar */}
          <div className="share-card-actions mt-5 flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-4 no-print">
            <button
              type="button"
              onClick={handleCopyMarkdown}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition hover:bg-[var(--bg-hover)]"
            >
              {feedback?.action === 'markdown' ? (
                <Check className="h-3.5 w-3.5 text-[var(--status-live)]" aria-hidden="true" />
              ) : (
                <FileText className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
              )}
              {feedback?.action === 'markdown' ? 'Copied!' : 'Copy Markdown'}
            </button>

            <button
              type="button"
              onClick={handleCopyJson}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition hover:bg-[var(--bg-hover)]"
            >
              {feedback?.action === 'json' ? (
                <Check className="h-3.5 w-3.5 text-[var(--status-live)]" aria-hidden="true" />
              ) : (
                <FileCode2 className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
              )}
              {feedback?.action === 'json' ? 'Copied!' : 'Copy JSON'}
            </button>

            <button
              type="button"
              onClick={handleDownloadSvg}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition hover:bg-[var(--bg-hover)]"
            >
              {feedback?.action === 'svg' ? (
                <Check className="h-3.5 w-3.5 text-[var(--status-live)]" aria-hidden="true" />
              ) : (
                <Download className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
              )}
              Download SVG
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition hover:bg-[var(--bg-hover)]"
            >
              <Printer className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
              Print / Save PDF
            </button>

            <button
              type="button"
              onClick={handleCopyUrl}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-[var(--radius-md)] bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-[var(--text-inverse)] transition hover:bg-[var(--accent-strong)]"
            >
              {feedback?.action === 'url' ? (
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {feedback?.action === 'url' ? 'Copied!' : 'Copy Share URL'}
            </button>

            <span className="ml-auto hidden items-center gap-1 text-[10px] text-[var(--text-muted)] lg:inline-flex">
              <Copy className="h-3 w-3" aria-hidden="true" />
              Generated {formattedDate}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
