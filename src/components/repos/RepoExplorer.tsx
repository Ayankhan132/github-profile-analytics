import {
  ArrowDown,
  ArrowUp,
  FolderGit2,
  LayoutGrid,
  List,
  Search,
  X,
} from 'lucide-react';
import { EmptyState } from '../feedback/EmptyState';
import { RepoCardGrid } from './RepoCardGrid';
import { RepoTable } from './RepoTable';
import type { UseRepoFilterResult } from '../../hooks/useRepoFilter';
import type { RepoFilterKind, RepoSortKey } from '../../types/github';

export interface RepoExplorerProps {
  totalRepoCount: number;
  filter: UseRepoFilterResult;
  nowMs?: number;
}

const KIND_OPTIONS: Array<{ value: RepoFilterKind; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'original', label: 'Original' },
  { value: 'fork', label: 'Forks' },
  { value: 'active', label: 'Active' },
  { value: 'archived', label: 'Archived' },
];

const SORT_OPTIONS: Array<{ value: RepoSortKey; label: string }> = [
  { value: 'stars', label: 'Stars' },
  { value: 'forks', label: 'Forks' },
  { value: 'updated', label: 'Last Push' },
  { value: 'health', label: 'Health Score' },
  { value: 'velocity', label: 'Velocity (stars/mo)' },
  { value: 'name', label: 'Name' },
];

export function RepoExplorer({
  totalRepoCount,
  filter,
  nowMs,
}: RepoExplorerProps) {
  const {
    searchQuery,
    setSearchQuery,
    languageFilter,
    setLanguageFilter,
    filterKind,
    setFilterKind,
    sortKey,
    setSortKey,
    sortDirection,
    toggleSortDirection,
    handleColumnSort,
    viewMode,
    setViewMode,
    availableLanguages,
    filteredRepos,
    hasActiveFilters,
    clearFilters,
  } = filter;

  return (
    <section
      id="repo-explorer"
      aria-labelledby="repo-explorer-heading"
      className="dp-surface p-5 scroll-mt-24"
    >
      {/* Header Row */}
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2
            id="repo-explorer-heading"
            className="flex items-center gap-2 text-base font-semibold text-[var(--text-primary)]"
          >
            <FolderGit2 className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
            Repository Explorer
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            Showing{' '}
            <strong className="font-mono-data text-[var(--text-primary)] tabular-nums">
              {filteredRepos.length}
            </strong>{' '}
            of{' '}
            <strong className="font-mono-data text-[var(--text-primary)] tabular-nums">
              {totalRepoCount}
            </strong>{' '}
            repositories · <span className="text-[var(--text-muted)]">*Issues count includes open PRs</span>
          </p>
        </div>

        {/* View Toggle */}
        <div
          className="inline-flex rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-0.5"
          role="group"
          aria-label="Repository layout view"
        >
          <button
            type="button"
            onClick={() => setViewMode('table')}
            aria-pressed={viewMode === 'table'}
            className={`inline-flex cursor-pointer items-center gap-1 rounded-[5px] px-2.5 py-1 text-xs font-medium transition ${
              viewMode === 'table'
                ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-sm'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            <List className="h-3.5 w-3.5" aria-hidden="true" />
            Table
          </button>
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            aria-pressed={viewMode === 'grid'}
            className={`inline-flex cursor-pointer items-center gap-1 rounded-[5px] px-2.5 py-1 text-xs font-medium transition ${
              viewMode === 'grid'
                ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-sm'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
            Grid
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="mb-4 space-y-3">
        <div className="flex flex-col gap-2.5 md:flex-row md:items-center">
          {/* Search Input */}
          <div className="relative flex-1 min-w-0">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter by name, description, or topic…"
              aria-label="Filter repositories"
              className="h-9 w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] pl-8 pr-8 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-soft)]"
            />
            {searchQuery.length > 0 ? (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear repository search"
                className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer rounded-full p-1 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Language Dropdown */}
            <select
              value={languageFilter}
              onChange={(e) => setLanguageFilter(e.target.value)}
              aria-label="Filter by programming language"
              className="h-9 cursor-pointer rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-soft)]"
            >
              <option value="all">All Languages</option>
              {availableLanguages.map((lang) => (
                <option key={lang} value={lang}>
                  {lang}
                </option>
              ))}
            </select>

            {/* Sort Dropdown + Direction Toggle */}
            <div className="inline-flex items-center overflow-hidden rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-inset)]">
              <select
                value={sortKey}
                onChange={(e) => setSortKey(e.target.value as RepoSortKey)}
                aria-label="Sort repositories by"
                className="h-9 cursor-pointer bg-transparent px-2.5 text-xs text-[var(--text-primary)] focus:outline-none"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value} className="bg-[var(--bg-surface)]">
                    Sort: {opt.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={toggleSortDirection}
                aria-label={
                  sortDirection === 'asc'
                    ? 'Sort ascending (click for descending)'
                    : 'Sort descending (click for ascending)'
                }
                title={sortDirection === 'asc' ? 'Ascending' : 'Descending'}
                className="flex h-9 w-9 cursor-pointer items-center justify-center border-l border-[var(--border-subtle)] text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
              >
                {sortDirection === 'asc' ? (
                  <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Kind Filter Pills + Clear */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Filter repositories by type"
          >
            {KIND_OPTIONS.map((opt) => {
              const active = filterKind === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setFilterKind(opt.value)}
                  aria-pressed={active}
                  className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition ${
                    active
                      ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {hasActiveFilters ? (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            >
              <X className="h-3 w-3" aria-hidden="true" />
              Clear filters
            </button>
          ) : null}
        </div>
      </div>

      {/* Results */}
      {totalRepoCount === 0 ? (
        <EmptyState
          title="No public repositories yet"
          description="This GitHub account does not have any public repositories to analyze."
        />
      ) : filteredRepos.length === 0 ? (
        <EmptyState
          title="No matching repositories"
          description="Try adjusting your search query, language filter, or repository type."
          action={
            <button
              type="button"
              onClick={clearFilters}
              className="cursor-pointer rounded-[var(--radius-md)] bg-[var(--accent)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-inverse)] transition hover:bg-[var(--accent-strong)]"
            >
              Clear filters
            </button>
          }
        />
      ) : viewMode === 'table' ? (
        <RepoTable
          repos={filteredRepos}
          sortKey={sortKey}
          sortDirection={sortDirection}
          onSort={handleColumnSort}
          nowMs={nowMs}
        />
      ) : (
        <RepoCardGrid repos={filteredRepos} nowMs={nowMs} />
      )}
    </section>
  );
}
