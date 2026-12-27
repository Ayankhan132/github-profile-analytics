import { describe, expect, it } from 'vitest';
import {
  buildJsonSummary,
  buildMarkdownSummary,
  buildShareSvg,
  formatCompactNumber,
  formatRelativeTime,
  formatResetCountdown,
} from '../../src/lib/format';
import { DEMO_ANCHOR_MS, buildDemoPayload } from '../../src/data/demoProfiles';
import { computeProfileAnalytics } from '../../src/lib/analytics';

describe('formatCompactNumber', () => {
  it('formats small, thousands, and millions cleanly', () => {
    expect(formatCompactNumber(0)).toBe('0');
    expect(formatCompactNumber(999)).toBe('999');
    expect(formatCompactNumber(1000)).toBe('1k');
    expect(formatCompactNumber(1240)).toBe('1.2k');
    expect(formatCompactNumber(145000)).toBe('145k');
    expect(formatCompactNumber(1_420_000)).toBe('1.4M');
    expect(formatCompactNumber(-2500)).toBe('-2.5k');
    expect(formatCompactNumber(Number.NaN)).toBe('0');
  });
});

describe('formatRelativeTime', () => {
  const now = Date.parse('2026-12-27T18:00:00Z');

  it('handles null/empty/invalid timestamps and relative units', () => {
    expect(formatRelativeTime(null, now)).toBe('Never pushed');
    expect(formatRelativeTime('', now)).toBe('Never pushed');
    expect(formatRelativeTime('not-a-date', now)).toBe('Unknown');
    expect(formatRelativeTime(now - 20_000, now)).toBe('just now');
    expect(formatRelativeTime(now - 5 * 60_000, now)).toBe('5m ago');
    expect(formatRelativeTime(now - 3 * 3600_000, now)).toBe('3h ago');
    expect(formatRelativeTime(now - 4 * 86400_000, now)).toBe('4d ago');
    expect(formatRelativeTime(now - 65 * 86400_000, now)).toBe('2mo ago');
    expect(formatRelativeTime(now - 400 * 86400_000, now)).toBe('1y ago');
  });
});

describe('formatResetCountdown', () => {
  const now = 1_000_000;

  it('formats future reset countdowns accurately', () => {
    expect(formatResetCountdown(null, now)).toBe('soon');
    expect(formatResetCountdown(now - 1000, now)).toBe('now');
    expect(formatResetCountdown(now + 45_000, now)).toBe('in 45s');
    expect(formatResetCountdown(now + 24 * 60_000, now)).toBe('in 24m');
    expect(formatResetCountdown(now + 75 * 60_000, now)).toBe('in 1h 15m');
    expect(formatResetCountdown(now + 120 * 60_000, now)).toBe('in 2h');
  });
});

describe('export builders', () => {
  const demo = buildDemoPayload('maya-lin-dev');
  const analytics = computeProfileAnalytics(demo.user, demo.repos, demo.events, {
    nowMs: DEMO_ANCHOR_MS,
  });

  it('builds Markdown summary with share URL and demo note', () => {
    const md = buildMarkdownSummary(analytics, {
      shareUrl: 'https://devpulse.example/?user=maya-lin-dev',
      source: 'demo',
    });
    expect(md).toContain('Maya Lin (@maya-lin-dev)');
    expect(md).toContain('Profile Health:');
    expect(md).toContain('pulse-query');
    expect(md).toContain('sample demo data');
    expect(md).toContain('https://devpulse.example/?user=maya-lin-dev');
  });

  it('sanitizes unsafe URLs to plain text in Markdown summary', () => {
    const unsafeUser = {
      ...demo.user,
      html_url: 'javascript:alert(1)',
    };
    const unsafeRepos = demo.repos.map((repo) => ({
      ...repo,
      html_url: 'javascript:alert(2)',
    }));
    const unsafeAnalytics = computeProfileAnalytics(unsafeUser, unsafeRepos, demo.events, {
      nowMs: DEMO_ANCHOR_MS,
    });
    const md = buildMarkdownSummary(unsafeAnalytics);
    expect(md).not.toContain('javascript:');
    expect(md).toContain('### DevPulse Summary — Maya Lin (@maya-lin-dev)');
    expect(md).toContain(`- **Flagship Repo:** ${unsafeAnalytics.kpis.mostStarredRepo?.name} (`);
  });

  it('builds valid structured JSON summary', () => {
    const raw = buildJsonSummary(analytics, {
      source: 'demo',
      generatedAt: '2026-12-27T18:00:00Z',
    });
    const parsed = JSON.parse(raw) as {
      generatedBy: string;
      profile: { login: string; type: string };
      metrics: { totalStars: number };
      health: { overallScore: number; grade: string };
      topLanguages: unknown[];
    };
    expect(parsed.generatedBy).toBe('DevPulse');
    expect(parsed.profile.login).toBe('maya-lin-dev');
    expect(parsed.metrics.totalStars).toBeGreaterThan(0);
    expect(parsed.health.overallScore).toBeGreaterThan(0);
    expect(parsed.topLanguages.length).toBeGreaterThan(0);
  });

  it('builds valid standalone SVG card and escapes XML characters', () => {
    const trickyUser = {
      ...demo.user,
      name: 'Maya <Dev> & "Friends"',
      bio: "Building tools with <React> & 'TS'",
    };
    const trickyAnalytics = computeProfileAnalytics(trickyUser, demo.repos, demo.events, {
      nowMs: DEMO_ANCHOR_MS,
    });
    const svg = buildShareSvg(trickyAnalytics, { theme: 'dark', source: 'demo' });
    expect(svg).toContain('<svg xmlns="http://www.w3.org/2000/svg"');
    expect(svg).toContain('Maya &lt;Dev&gt; &amp; &quot;Friends&quot;');
    expect(svg).not.toContain('Maya <Dev>');
    expect(svg).toContain('SAMPLE DEMO DATA');
    expect(svg).toContain('</svg>');

    const lightSvg = buildShareSvg(analytics, { theme: 'light', source: 'live' });
    expect(lightSvg).toContain('#f6f8fa');
    expect(lightSvg).toContain('DEVPULSE SNAPSHOT');
  });
});
