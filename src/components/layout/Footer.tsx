import { Activity } from 'lucide-react';

export function Footer() {
  return (
    <footer className="mt-10 border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)] no-print">
      <div className="mx-auto flex max-w-[var(--container-max)] flex-col items-center justify-between gap-2 px-4 py-6 text-center text-xs text-[var(--text-muted)] sm:flex-row sm:px-6 sm:text-left">
        <div className="inline-flex items-center gap-2">
          <Activity className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
          <span className="font-semibold text-[var(--text-secondary)]">DevPulse</span>
          <span>— GitHub Profile &amp; Repository Analytics Dashboard</span>
        </div>
        <p className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
          <span>
            Powered by GitHub REST API v3 · Runs 100% in your browser · Zero backend
          </span>
          <span aria-hidden="true">·</span>
          <a href="#how-it-works" className="font-medium text-[var(--accent)] hover:underline">
            How it works
          </a>
        </p>
      </div>
    </footer>
  );
}
