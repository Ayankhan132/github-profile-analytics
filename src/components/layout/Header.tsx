import { useState, type FormEvent } from 'react';
import { Moon, Search, Sparkles, Sun, X } from 'lucide-react';
import { DEMO_PROFILES } from '../../data/demoProfiles';
import { normalizeAndValidateUsername } from '../../lib/url';
import type { DataSource, ThemeMode } from '../../types/github';

export interface HeaderProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onSearch: (username: string) => void;
  onSelectDemo: (username: string) => void;
  activeUsername: string | null;
  activeSource: DataSource | null;
  isLoading: boolean;
}

export function Header({
  theme,
  onToggleTheme,
  onSearch,
  onSelectDemo,
  activeUsername,
  activeSource,
  isLoading,
}: HeaderProps) {
  const [inputValue, setInputValue] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = normalizeAndValidateUsername(inputValue);
    if (!result.valid) {
      setValidationError(result.error ?? 'Enter a valid GitHub username.');
      return;
    }
    setValidationError(null);
    onSearch(result.username);
  };

  const handleClear = () => {
    setInputValue('');
    setValidationError(null);
  };

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/90 backdrop-blur-md no-print">
      <div className="mx-auto max-w-[var(--container-max)] px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3 md:flex-nowrap">
          {/* Brand */}
          <a
            href="#main-content"
            className="flex shrink-0 items-center gap-2.5 text-[var(--text-primary)] no-underline hover:no-underline"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)]">
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M2 12H6.5L9 5L13 19L15.5 9.5L17.5 12H22"
                  stroke="var(--accent)"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <div className="leading-tight">
              <span className="block text-base font-bold tracking-tight text-[var(--text-primary)]">
                DevPulse
              </span>
              <span className="hidden text-[11px] text-[var(--text-muted)] sm:block">
                GitHub Analytics
              </span>
            </div>
          </a>

          {/* Search Form */}
          <form
            role="search"
            onSubmit={handleSubmit}
            className="order-3 w-full md:order-2 md:max-w-lg md:flex-1"
            noValidate
          >
            <div className="relative flex items-center gap-2">
              <div className="relative flex-1 min-w-0">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  name="username"
                  value={inputValue}
                  onChange={(e) => {
                    setInputValue(e.target.value);
                    if (validationError) setValidationError(null);
                  }}
                  placeholder="GitHub username or URL…"
                  aria-label="GitHub username or profile URL"
                  aria-invalid={validationError ? 'true' : 'false'}
                  aria-describedby={validationError ? 'search-error' : undefined}
                  autoComplete="off"
                  spellCheck={false}
                  className={`h-10 w-full rounded-[var(--radius-md)] border bg-[var(--bg-surface)] pl-9 pr-9 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition focus:outline-none focus:ring-2 ${
                    validationError
                      ? 'border-[var(--status-error)] focus:border-[var(--status-error)] focus:ring-[var(--status-error-soft)]'
                      : 'border-[var(--border-subtle)] focus:border-[var(--accent)] focus:ring-[var(--accent-soft)]'
                  }`}
                />
                {inputValue.length > 0 ? (
                  <button
                    type="button"
                    onClick={handleClear}
                    aria-label="Clear search input"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded-full p-1 text-[var(--text-muted)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ) : null}
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="h-10 shrink-0 cursor-pointer rounded-[var(--radius-md)] bg-[var(--accent)] px-4 text-sm font-semibold text-[var(--text-inverse)] shadow-sm transition hover:bg-[var(--accent-strong)] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isLoading ? 'Loading…' : 'Analyze'}
              </button>
            </div>

            {validationError ? (
              <p
                id="search-error"
                role="alert"
                className="mt-1.5 text-xs font-medium text-[var(--status-error-text)]"
              >
                {validationError}
              </p>
            ) : null}
          </form>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={
              theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'
            }
            title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="order-2 flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] active:scale-[0.96] md:order-3"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Quick-Pick Demo Chips */}
        <div className="no-scrollbar mt-2.5 flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5 text-xs sm:flex-wrap sm:overflow-visible sm:pb-0">
          <span className="mr-0.5 inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-[var(--text-muted)]">
            <Sparkles className="h-3 w-3 text-[var(--accent)]" aria-hidden="true" />
            Try demo:
          </span>
          {DEMO_PROFILES.map((demo) => {
            const isActive =
              (activeSource === 'demo' || activeSource === 'demo-fallback') &&
              activeUsername?.toLowerCase() === demo.username.toLowerCase();
            return (
              <button
                key={demo.username}
                type="button"
                onClick={() => {
                  setValidationError(null);
                  onSelectDemo(demo.username);
                }}
                aria-pressed={isActive}
                className={`inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition active:scale-[0.98] ${
                  isActive
                    ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span className="font-mono-data">{demo.username}</span>
                <span className="hidden text-[var(--text-muted)] sm:inline">
                  · {demo.tagline}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
}
