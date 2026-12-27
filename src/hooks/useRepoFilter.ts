import { useCallback, useMemo, useState } from 'react';
import type {
  EnrichedRepo,
  RepoFilterKind,
  RepoSortKey,
  RepoViewMode,
  SortDirection,
} from '../types/github';

function getInitialViewMode(): RepoViewMode {
  if (typeof window !== 'undefined' && typeof window.innerWidth === 'number') {
    return window.innerWidth < 768 ? 'grid' : 'table';
  }
  return 'table';
}

export interface UseRepoFilterResult {
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  languageFilter: string;
  setLanguageFilter: (lang: string) => void;
  filterKind: RepoFilterKind;
  setFilterKind: (kind: RepoFilterKind) => void;
  sortKey: RepoSortKey;
  setSortKey: (key: RepoSortKey) => void;
  sortDirection: SortDirection;
  setSortDirection: (dir: SortDirection) => void;
  toggleSortDirection: () => void;
  handleColumnSort: (key: RepoSortKey) => void;
  viewMode: RepoViewMode;
  setViewMode: (mode: RepoViewMode) => void;
  availableLanguages: string[];
  filteredRepos: EnrichedRepo[];
  hasActiveFilters: boolean;
  clearFilters: () => void;
}

/**
 * Client-side repository search, language/kind filtering, sorting, and view mode hook.
 */
export function useRepoFilter(repos: EnrichedRepo[]): UseRepoFilterResult {
  const [searchQuery, setSearchQuery] = useState('');
  const [languageFilter, setLanguageFilter] = useState('all');
  const [filterKind, setFilterKind] = useState<RepoFilterKind>('all');
  const [sortKey, setSortKeyState] = useState<RepoSortKey>('stars');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [viewMode, setViewMode] = useState<RepoViewMode>(getInitialViewMode);

  const availableLanguages = useMemo(() => {
    const set = new Set<string>();
    for (const repo of repos) {
      if (repo.language && repo.language.trim().length > 0) {
        set.add(repo.language.trim());
      } else {
        set.add('Unspecified');
      }
    }
    return [...set].sort((a, b) => a.localeCompare(b));
  }, [repos]);

  const setSortKey = useCallback((key: RepoSortKey) => {
    setSortKeyState(key);
    setSortDirection(key === 'name' ? 'asc' : 'desc');
  }, []);

  const toggleSortDirection = useCallback(() => {
    setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
  }, []);

  const handleColumnSort = useCallback(
    (key: RepoSortKey) => {
      if (key === sortKey) {
        setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
      } else {
        setSortKeyState(key);
        setSortDirection(key === 'name' ? 'asc' : 'desc');
      }
    },
    [sortKey],
  );

  const clearFilters = useCallback(() => {
    setSearchQuery('');
    setLanguageFilter('all');
    setFilterKind('all');
  }, []);

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    languageFilter !== 'all' ||
    filterKind !== 'all';

  const filteredRepos = useMemo(() => {
    const needle = searchQuery.trim().toLowerCase();

    const matched = repos.filter((repo) => {
      if (filterKind === 'original' && repo.fork) return false;
      if (filterKind === 'fork' && !repo.fork) return false;
      if (filterKind === 'active' && !repo.isActive) return false;
      if (filterKind === 'archived' && !repo.archived) return false;

      if (languageFilter !== 'all') {
        const repoLang = repo.language?.trim() || 'Unspecified';
        if (repoLang.toLowerCase() !== languageFilter.toLowerCase()) {
          return false;
        }
      }

      if (needle.length > 0) {
        const inName = repo.name.toLowerCase().includes(needle);
        const inDesc = (repo.description ?? '').toLowerCase().includes(needle);
        const inTopics = (repo.topics ?? []).some((t) =>
          t.toLowerCase().includes(needle),
        );
        const inLang = repo.primaryLanguage.toLowerCase().includes(needle);
        if (!inName && !inDesc && !inTopics && !inLang) {
          return false;
        }
      }

      return true;
    });

    const dirMultiplier = sortDirection === 'asc' ? 1 : -1;

    return [...matched].sort((a, b) => {
      let cmp = 0;
      switch (sortKey) {
        case 'stars':
          cmp = a.stargazers_count - b.stargazers_count;
          break;
        case 'forks':
          cmp = a.forks_count - b.forks_count;
          break;
        case 'health':
          cmp = a.health.score - b.health.score;
          break;
        case 'velocity':
          cmp = a.starsPerMonth - b.starsPerMonth;
          break;
        case 'updated': {
          const aMs = a.pushed_at ? Date.parse(a.pushed_at) : 0;
          const bMs = b.pushed_at ? Date.parse(b.pushed_at) : 0;
          cmp = (Number.isFinite(aMs) ? aMs : 0) - (Number.isFinite(bMs) ? bMs : 0);
          break;
        }
        case 'name':
          cmp = a.name.localeCompare(b.name);
          break;
      }
      if (cmp !== 0) return cmp * dirMultiplier;
      return a.name.localeCompare(b.name);
    });
  }, [repos, searchQuery, languageFilter, filterKind, sortKey, sortDirection]);

  return {
    searchQuery,
    setSearchQuery,
    languageFilter,
    setLanguageFilter,
    filterKind,
    setFilterKind,
    sortKey,
    setSortKey,
    sortDirection,
    setSortDirection,
    toggleSortDirection,
    handleColumnSort,
    viewMode,
    setViewMode,
    availableLanguages,
    filteredRepos,
    hasActiveFilters,
    clearFilters,
  };
}
