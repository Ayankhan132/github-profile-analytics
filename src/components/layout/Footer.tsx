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
        <p>
          Powered by GitHub REST API v3 · Zero-backend client architecture · Automatic offline demo fallback
        </p>
      </div>
    </footer>
  );
}
