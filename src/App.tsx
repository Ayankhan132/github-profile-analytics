import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityChart } from './components/charts/ActivityChart';
import { LanguageChart } from './components/charts/LanguageChart';
import { TopReposChart } from './components/charts/TopReposChart';
import { DashboardSkeleton } from './components/feedback/DashboardSkeleton';
import { ErrorState } from './components/feedback/ErrorState';
import { HealthSummaryPanel } from './components/health/HealthSummaryPanel';
import { HowItWorksPanel } from './components/info/HowItWorksPanel';
import { Footer } from './components/layout/Footer';
import { Header } from './components/layout/Header';
import { StatusBanner } from './components/layout/StatusBanner';
import { KpiGrid } from './components/profile/KpiGrid';
import { ProfileOverviewCard } from './components/profile/ProfileOverviewCard';
import { RepoExplorer } from './components/repos/RepoExplorer';
import { ShareSummaryCard } from './components/share/ShareSummaryCard';
import { DEMO_ANCHOR_MS } from './data/demoProfiles';
import { useProfileData } from './hooks/useProfileData';
import { useRepoFilter } from './hooks/useRepoFilter';
import { useTheme } from './hooks/useTheme';
import { computeProfileAnalytics } from './lib/analytics';
import type { LanguageMode } from './types/github';

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const {
    status,
    payload,
    error,
    lastAttemptedUser,
    loadLiveProfile,
    loadDemoProfile,
    retryLast,
  } = useProfileData();

  const [languageMode, setLanguageMode] = useState<LanguageMode>('count');
  const [includeForksInLanguages, setIncludeForksInLanguages] = useState(false);

  const referenceNowMs = useMemo(() => {
    if (!payload) return Date.now();
    if (payload.source === 'demo' || payload.source === 'demo-fallback') {
      return DEMO_ANCHOR_MS;
    }
    return payload.fetchedAt;
  }, [payload]);

  const analytics = useMemo(() => {
    if (!payload) return null;
    return computeProfileAnalytics(payload.user, payload.repos, payload.events, {
      nowMs: referenceNowMs,
      languageMode,
      includeForksInLanguages,
    });
  }, [payload, referenceNowMs, languageMode, includeForksInLanguages]);

  const repoFilter = useRepoFilter(analytics?.repos ?? []);
  const prevUserLoginRef = useRef<string | null>(null);

  // Reset repository filters when switching to a different profile
  const { clearFilters, setLanguageFilter } = repoFilter;
  useEffect(() => {
    const login = payload?.user.login ?? null;
    if (prevUserLoginRef.current && login && prevUserLoginRef.current !== login) {
      clearFilters();
    }
    prevUserLoginRef.current = login;
  }, [payload?.user.login, clearFilters]);

  const handleLanguageSelect = useCallback(
    (language: string) => {
      setLanguageFilter(language);
      if (language !== 'all') {
        const explorerEl = document.getElementById('repo-explorer');
        if (explorerEl && typeof explorerEl.scrollIntoView === 'function') {
          explorerEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }
    },
    [setLanguageFilter],
  );

  const handleSearch = useCallback(
    (username: string) => {
      void loadLiveProfile(username);
    },
    [loadLiveProfile],
  );

  const handleRefresh = useCallback(() => {
    if (!payload) return;
    if (payload.source === 'demo') {
      void loadLiveProfile(payload.user.login, { bypassCache: true });
    } else if (payload.source === 'demo-fallback' || payload.isStaleCache) {
      void retryLast();
    } else {
      void loadLiveProfile(payload.user.login, { bypassCache: true });
    }
  }, [payload, loadLiveProfile, retryLast]);

  const liveAnnouncement =
    status === 'loading'
      ? `Loading GitHub profile for ${lastAttemptedUser ?? 'requested user'}…`
      : status === 'error'
        ? error?.message ?? 'Failed to load profile.'
        : payload
          ? `Loaded ${payload.user.login} (${payload.source}).`
          : '';

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <Header
        theme={theme}
        onToggleTheme={toggleTheme}
        onSearch={handleSearch}
        onSelectDemo={loadDemoProfile}
        activeUsername={payload?.user.login ?? null}
        activeSource={payload?.source ?? null}
        isLoading={status === 'loading'}
      />

      <main
        id="main-content"
        className="mx-auto w-full max-w-[var(--container-max)] flex-1 space-y-6 px-4 py-6 sm:px-6"
      >
        <div className="sr-only" aria-live="polite" aria-atomic="true">
          {liveAnnouncement}
        </div>

        {status === 'loading' ? (
          <DashboardSkeleton />
        ) : status === 'error' && error ? (
          <ErrorState
            error={error}
            attemptedUser={lastAttemptedUser}
            onRetry={() => void retryLast()}
            onSelectDemo={loadDemoProfile}
          />
        ) : payload && analytics ? (
          <>
            <StatusBanner
              payload={payload}
              isLoading={false}
              onRefresh={handleRefresh}
            />

            <ProfileOverviewCard user={analytics.user} />

            <KpiGrid kpis={analytics.kpis} />

            {/* Primary Charts Row */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <LanguageChart
                languages={analytics.languages}
                languageMode={languageMode}
                onLanguageModeChange={setLanguageMode}
                includeForks={includeForksInLanguages}
                onIncludeForksChange={setIncludeForksInLanguages}
                activeLanguageFilter={repoFilter.languageFilter}
                onSelectLanguage={handleLanguageSelect}
              />

              <TopReposChart
                topByStars={analytics.topReposByStars}
                topByForks={analytics.topReposByForks}
                topByVelocity={analytics.topReposByVelocity}
              />
            </div>

            {/* Activity & Health Row */}
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
              <div className="xl:col-span-7">
                <ActivityChart
                  timeline={analytics.activityTimeline}
                  eventTypeList={analytics.eventTypeList}
                  totalEventsCount={analytics.totalEventsCount}
                />
              </div>
              <div className="xl:col-span-5">
                <HealthSummaryPanel
                  health={analytics.health}
                  accountType={analytics.user.type}
                />
              </div>
            </div>

            {/* Repository Explorer */}
            <RepoExplorer
              totalRepoCount={analytics.repos.length}
              filter={repoFilter}
              nowMs={referenceNowMs}
            />

            {/* Shareable Summary Card */}
            <ShareSummaryCard
              analytics={analytics}
              source={payload.source}
              theme={theme}
              fetchedAt={referenceNowMs}
            />
          </>
        ) : null}

        {/* Always-available explanation of how DevPulse runs locally */}
        <HowItWorksPanel />
      </main>

      <Footer />
    </div>
  );
}
