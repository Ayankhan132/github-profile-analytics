import { describe, expect, it } from 'vitest';
import {
  gradeFromScore,
  scoreProfileHealth,
  scoreRepoHealth,
} from '../../src/lib/healthScore';
import { computeProfileAnalytics } from '../../src/lib/analytics';
import { DEMO_ANCHOR_MS, buildDemoPayload } from '../../src/data/demoProfiles';
import type { GitHubRepoDto, GitHubUserDto } from '../../src/types/github';

const NOW = DEMO_ANCHOR_MS;

function makeBaseRepo(overrides: Partial<GitHubRepoDto> = {}): GitHubRepoDto {
  return {
    id: 1,
    name: 'sample',
    full_name: 'user/sample',
    html_url: 'https://github.com/user/sample',
    description: null,
    fork: false,
    archived: false,
    disabled: false,
    language: 'TypeScript',
    stargazers_count: 0,
    forks_count: 0,
    watchers_count: 0,
    open_issues_count: 0,
    has_issues: true,
    has_wiki: false,
    has_pages: false,
    has_discussions: false,
    topics: [],
    license: null,
    homepage: null,
    default_branch: 'main',
    size: 100,
    created_at: new Date(NOW - 120 * 86400_000).toISOString(),
    updated_at: new Date(NOW - 5 * 86400_000).toISOString(),
    pushed_at: null,
    ...overrides,
  };
}

describe('gradeFromScore', () => {
  it('maps score boundaries to exact grade bands', () => {
    expect(gradeFromScore(100)).toBe('A+');
    expect(gradeFromScore(90)).toBe('A+');
    expect(gradeFromScore(89)).toBe('A');
    expect(gradeFromScore(80)).toBe('A');
    expect(gradeFromScore(79)).toBe('B');
    expect(gradeFromScore(70)).toBe('B');
    expect(gradeFromScore(69)).toBe('C');
    expect(gradeFromScore(60)).toBe('C');
    expect(gradeFromScore(59)).toBe('D');
    expect(gradeFromScore(45)).toBe('D');
    expect(gradeFromScore(44)).toBe('F');
    expect(gradeFromScore(0)).toBe('F');
    expect(gradeFromScore(-10)).toBe('F');
    expect(gradeFromScore(120)).toBe('A+');
  });
});

describe('scoreRepoHealth', () => {
  it('awards a high A+ score to a well-documented, active, popular repo', () => {
    const repo = makeBaseRepo({
      description: 'Fast, type-safe developer analytics toolkit for modern teams.',
      topics: ['typescript', 'analytics', 'react', 'vite'],
      license: { key: 'mit', name: 'MIT License', spdx_id: 'MIT' },
      homepage: 'https://example.dev',
      pushed_at: new Date(NOW - 5 * 86400_000).toISOString(),
      stargazers_count: 1500,
      forks_count: 200,
      open_issues_count: 8,
    });
    const result = scoreRepoHealth(repo, NOW);
    expect(result.score).toBe(100);
    expect(result.grade).toBe('A+');
    expect(result.criteria).toHaveLength(8);
  });

  it('guards nullable fields and empty strings cleanly (octocat/Hello-World pattern)', () => {
    const repo = makeBaseRepo({
      homepage: '',
      language: null,
      license: null,
      topics: [],
      description: null,
      pushed_at: null,
      archived: true,
      has_issues: true,
      open_issues_count: 50,
    });
    const result = scoreRepoHealth(repo, NOW);
    expect(result.score).toBeGreaterThanOrEqual(0);
    expect(result.score).toBeLessThan(30);
    expect(result.grade).toBe('F');
    expect(result.reasons).toContain('Missing description');
    expect(result.reasons).toContain('No license');
    expect(result.reasons).toContain('Archived');
  });
});

describe('scoreProfileHealth', () => {
  const baseUser: GitHubUserDto = {
    login: 'dev',
    id: 1,
    avatar_url: 'https://avatars.githubusercontent.com/u/1',
    html_url: 'https://github.com/dev',
    type: 'User',
    name: 'Dev User',
    company: null,
    blog: '',
    location: null,
    bio: null,
    twitter_username: null,
    public_repos: 0,
    public_gists: 0,
    followers: 0,
    following: 0,
    created_at: new Date(NOW - 365 * 86400_000).toISOString(),
    updated_at: new Date(NOW - 10 * 86400_000).toISOString(),
  };

  it('handles 0-repo profile without NaN and produces actionable tips', () => {
    const summary = scoreProfileHealth(baseUser, [], [], NOW);
    expect(Number.isNaN(summary.overallScore)).toBe(false);
    expect(summary.dimensions).toHaveLength(5);
    expect(summary.tips.some((t) => t.toLowerCase().includes('bio'))).toBe(true);
    expect(summary.tips.some((t) => t.toLowerCase().includes('first original'))).toBe(true);
  });

  it('scores Organization accounts fairly without User-only penalties', () => {
    const nordic = buildDemoPayload('nordic-ui-labs');
    const analytics = computeProfileAnalytics(nordic.user, nordic.repos, nordic.events, {
      nowMs: NOW,
    });
    const completeness = analytics.health.dimensions.find((d) => d.id === 'completeness');
    expect(completeness?.points).toBe(20);
    expect(analytics.health.overallScore).toBeGreaterThanOrEqual(85);
  });

  it('scores all-forked profiles with 0/20 originality', () => {
    const forkRepo = makeBaseRepo({ fork: true, stargazers_count: 10 });
    const analytics = computeProfileAnalytics(
      { ...baseUser, public_repos: 1 },
      [forkRepo],
      [],
      { nowMs: NOW },
    );
    const originality = analytics.health.dimensions.find((d) => d.id === 'originality');
    expect(originality?.points).toBe(0);
    expect(analytics.health.tips.some((t) => t.toLowerCase().includes('original project'))).toBe(
      true,
    );
  });
});
