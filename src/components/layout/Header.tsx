import { useState, type FormEvent } from 'react';
import { Moon, Search, Sun, X } from 'lucide-react';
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
    <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur-sm no-print">
      <div className="mx-auto max-w-[var(--container-max)] px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3 md:flex-nowrap">
          {/* Brand */}
          <a
            href="#main-content"
            className="flex shrink-0 items-center gap-2.5 text-[var(--text-primary)] no-underline hover:no-underline"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--bg-elevated)]">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M2 12H6.5L9 5L13 19L15.5 9.5L17.5 12H22"
                  stroke="var(--text-primary)"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <div className="leading-tight">
              <span className="block text-sm font-semibold tracking-tight text-[var(--text-primary)]">
                DevPulse
              </span>
              <span className="hidden text-[10px] font-medium uppercase tracking-wider text-[var(--text-muted)] sm:block">
                Repository Audit Report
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
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]"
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
                  placeholder="Enter GitHub username or profile URL"
                  aria-label="GitHub username or profile URL"
                  aria-invalid={validationError ? 'true' : 'false'}
                  aria-describedby={validationError ? 'search-error' : undefined}
                  autoComplete="off"
                  spellCheck={false}
                  className={`h-9 w-full rounded-[var(--radius-md)] border bg-[var(--bg-inset)] pl-8 pr-8 font-mono-data text-xs text-[var(--text-primary)] placeholder:font-sans placeholder:text-[var(--text-muted)] transition focus:outline-none ${
                    validationError
                      ? 'border-[var(--status-error)] focus:border-[var(--status-error)]'
                      : 'border-[var(--border-subtle)] focus:border-[var(--border-strong)]'
                  }`}
                />
                {inputValue.length > 0 ? (
                  <button
                    type="button"
                    onClick={handleClear}
                    aria-label="Clear search input"
                    className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer rounded-[var(--radius-sm)] p-1 text-[var(--text-muted)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ) : null}
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="h-9 shrink-0 cursor-pointer rounded-[var(--radius-md)] border border-transparent bg-[var(--text-primary)] px-4 text-xs font-semibold text-[var(--text-inverse)] transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isLoading ? 'Running…' : 'Analyze'}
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
            className="order-2 flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] md:order-3"
          >
            {theme === 'dark' ? (
              <Sun className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Moon className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Sample Profiles Bar */}
        <div className="no-scrollbar mt-2.5 flex flex-nowrap items-center gap-1.5 overflow-x-auto border-t border-[var(--border-subtle)] pt-2 text-xs sm:flex-wrap sm:overflow-visible">
          <span className="mr-1 shrink-0 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Samples:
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
                className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-[var(--radius-sm)] border px-2 py-0.5 text-[11px] font-medium transition ${
                  isActive
                    ? 'border-[var(--border-strong)] bg-[var(--bg-hover)] text-[var(--text-primary)]'
                    : 'border-transparent bg-transparent text-[var(--text-secondary)] hover:border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span className="font-mono-data">{demo.username}</span>
                <span className="hidden text-[var(--text-muted)] sm:inline">
                  / {demo.tagline}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
}
