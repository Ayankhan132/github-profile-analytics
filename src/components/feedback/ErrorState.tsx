import { AlertTriangle, FileText, RotateCcw, SearchX } from 'lucide-react';
import { DEMO_PROFILES } from '../../data/demoProfiles';
import type { ApiError } from '../../types/github';

export interface ErrorStateProps {
  error: ApiError;
  attemptedUser: string | null;
  onRetry: () => void;
  onSelectDemo: (username: string) => void;
}

export function ErrorState({
  error,
  attemptedUser,
  onRetry,
  onSelectDemo,
}: ErrorStateProps) {
  const isNotFound = error.code === 'NOT_FOUND';
  const isInvalid = error.code === 'INVALID_USERNAME';

  const title = isNotFound
    ? attemptedUser
      ? `GitHub user "@${attemptedUser}" not found`
      : 'GitHub user not found'
    : isInvalid
      ? 'Invalid GitHub username'
      : 'Unable to load live GitHub profile';

  return (
    <section
      className="dp-surface mx-auto max-w-2xl p-6 sm:p-8 text-center dp-fade-in"
      role="alert"
      aria-live="assertive"
    >
      <div
        className={`mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl ${
          isNotFound || isInvalid
            ? 'bg-[var(--status-error-soft)] text-[var(--status-error-text)]'
            : 'bg-[var(--status-demo-soft)] text-[var(--status-demo-text)]'
        }`}
      >
        {isNotFound ? (
          <SearchX className="h-6 w-6" aria-hidden="true" />
        ) : (
          <AlertTriangle className="h-6 w-6" aria-hidden="true" />
        )}
      </div>

      <h2 className="text-xl font-bold tracking-tight text-[var(--text-primary)]">
        {title}
      </h2>
      <p className="mt-2 text-sm text-[var(--text-secondary)]">
        {isNotFound
          ? 'Double-check the spelling of the username or organization handle. Private accounts or renamed handles cannot be fetched.'
          : error.message}
      </p>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        {!isInvalid ? (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex cursor-pointer items-center gap-2 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] transition hover:bg-[var(--bg-hover)]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Retry Live Lookup
          </button>
        ) : null}
      </div>

      <div className="mt-7 border-t border-[var(--border-subtle)] pt-5">
        <p className="mb-3 inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
          <FileText className="h-3.5 w-3.5 text-[var(--text-muted)]" aria-hidden="true" />
          Or explore a built-in demo profile
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2">
          {DEMO_PROFILES.map((demo) => (
            <button
              key={demo.username}
              type="button"
              onClick={() => onSelectDemo(demo.username)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--accent-border)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]"
            >
              <span className="font-mono-data">@{demo.username}</span>
              <span className="text-[var(--text-muted)]">· {demo.tagline}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
