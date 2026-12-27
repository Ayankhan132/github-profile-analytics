import { describe, expect, it } from 'vitest';
import { LANGUAGE_COLORS, computeProfileAnalytics } from '../../src/lib/analytics';
import { DEMO_ANCHOR_MS, DEMO_PROFILES, buildDemoPayload } from '../../src/data/demoProfiles';
import type { GitHubRepoDto } from '../../src/types/github';

const NOW = DEMO_ANCHOR_MS;

describe('computeProfileAnalytics', () => {
  it('computes complete analytics for all 3 bundled demo profiles', () => {
    for (const profile of DEMO_PROFILES) {
      const result = computeProfileAnalytics(profile.user, profile.repos, profile.events, {
        nowMs: NOW,
      });
      expect(result.kpis.totalRepoCount).toBe(profile.repos.length);
      expect(result.kpis.totalStars).toBeGreaterThan(0);
      expect(result.languages.length).toBeGreaterThan(0);
      expect(result.activityTimeline).toHaveLength(12);
      expect(result.topReposByStars.length).toBeGreaterThan(0);
      expect(result.topReposByVelocity.length).toBeGreaterThan(0);
      expect(result.health.overallScore).toBeGreaterThanOrEqual(70);
      expect(result.totalEventsCount).toBe(profile.events.length);
    }
  });

  it('supports count vs size-weighted language modes and fork inclusion toggle', () => {
    const demo = buildDemoPayload('maya-lin-dev');
    const originalCount = computeProfileAnalytics(demo.user, demo.repos, demo.events, {
      nowMs: NOW,
      languageMode: 'count',
      includeForksInLanguages: false,
    });
    const withForksSize = computeProfileAnalytics(demo.user, demo.repos, demo.events, {
      nowMs: NOW,
      languageMode: 'size',
      includeForksInLanguages: true,
    });

    expect(withForksSize.languageSourceCount).toBeGreaterThan(
      originalCount.languageSourceCount,
    );
    expect(originalCount.languages[0]?.color).toBe(LANGUAGE_COLORS.TypeScript);
    expect(withForksSize.languageMode).toBe('size');
  });

  it('guards 0 repos and all-null languages without NaN', () => {
    const demo = buildDemoPayload('maya-lin-dev');
    const empty = computeProfileAnalytics(
      { ...demo.user, public_repos: 0 },
      [],
      [],
      { nowMs: NOW },
    );
    expect(empty.kpis.totalStars).toBe(0);
    expect(empty.kpis.avgStarsPerOriginal).toBe(0);
    expect(empty.kpis.forkToStarRatio).toBe(0);
    expect(empty.kpis.topLanguage).toBeNull();
    expect(empty.languages).toEqual([]);
    expect(empty.activityTimeline).toHaveLength(12);
    expect(empty.totalEventsCount).toBe(0);

    const nullLangRepo: GitHubRepoDto = {
      ...demo.repos[0]!,
      id: 999,
      name: 'docs-only',
      full_name: 'maya-lin-dev/docs-only',
      language: null,
      fork: false,
      archived: false,
    };
    const nullLangResult = computeProfileAnalytics(demo.user, [nullLangRepo], [], {
      nowMs: NOW,
    });
    expect(nullLangResult.languages).toEqual([]);
    expect(nullLangResult.repos[0]?.primaryLanguage).toBe('Unspecified');
  });

  it('clamps repo age to >= 1 month when calculating star/fork velocity', () => {
    const demo = buildDemoPayload('maya-lin-dev');
    const brandNewRepo: GitHubRepoDto = {
      ...demo.repos[0]!,
      id: 500,
      name: 'viral-launch',
      full_name: 'maya-lin-dev/viral-launch',
      fork: false,
      archived: false,
      stargazers_count: 120,
      forks_count: 30,
      created_at: new Date(NOW - 2 * 86400_000).toISOString(), // 2 days old
    };

    const result = computeProfileAnalytics(demo.user, [brandNewRepo], [], {
      nowMs: NOW,
    });
    expect(result.topReposByVelocity[0]?.ageMonths).toBe(1);
    expect(result.topReposByVelocity[0]?.starsPerMonth).toBe(120);
    expect(result.topReposByVelocity[0]?.forksPerMonth).toBe(30);
  });

  it('labels public events cleanly and groups 6+ languages into Other', () => {
    const demo = buildDemoPayload('maya-lin-dev');
    const langs = [
      'TypeScript',
      'Python',
      'Go',
      'Rust',
      'CSS',
      'Shell',
      'Ruby',
      'Elixir',
    ];
    const manyRepos: GitHubRepoDto[] = langs.map((language, i) => ({
      ...demo.repos[0]!,
      id: 700 + i,
      name: `repo-${i}`,
      full_name: `maya-lin-dev/repo-${i}`,
      fork: false,
      archived: false,
      language,
      stargazers_count: 100 - i * 5,
    }));

    const result = computeProfileAnalytics(demo.user, manyRepos, demo.events, {
      nowMs: NOW,
    });
    expect(result.languages).toHaveLength(7); // top 6 + Other
    expect(result.languages[6]?.language).toBe('Other');
    expect(result.languages[6]?.repoCount).toBe(2);
    expect(result.eventTypeList.some((e) => e.label === 'Pushes')).toBe(true);
    expect(result.eventTypeList.some((e) => e.label === 'Pull Requests')).toBe(true);
  });
});
