import type { DataSource, ProfileAnalytics } from '../types/github';
import { sanitizeExternalUrl } from './url';

/**
 * Formats numbers compactly for KPI tiles and charts (e.g., 999, 1.2k, 1.4M).
 */
export function formatCompactNumber(value: number): string {
  if (!Number.isFinite(value)) return '0';
  const sign = value < 0 ? '-' : '';
  const abs = Math.abs(value);

  if (abs < 1000) {
    return `${sign}${Math.round(abs)}`;
  }
  if (abs < 1_000_000) {
    const scaled = abs / 1000;
    const formatted = scaled >= 100 ? scaled.toFixed(0) : scaled.toFixed(1).replace(/\.0$/, '');
    return `${sign}${formatted}k`;
  }
  const scaled = abs / 1_000_000;
  const formatted = scaled >= 100 ? scaled.toFixed(0) : scaled.toFixed(1).replace(/\.0$/, '');
  return `${sign}${formatted}M`;
}

/**
 * Formats an ISO timestamp or epoch ms as human-readable relative time.
 */
export function formatRelativeTime(
  input: string | number | null | undefined,
  nowMs: number = Date.now(),
): string {
  if (input === null || input === undefined || input === '') {
    return 'Never pushed';
  }
  const targetMs = typeof input === 'number' ? input : Date.parse(input);
  if (!Number.isFinite(targetMs)) {
    return 'Unknown';
  }

  const diffMs = nowMs - targetMs;
  if (diffMs < 60_000) return 'just now';

  const mins = Math.floor(diffMs / 60_000);
  if (mins < 60) return `${mins}m ago`;

  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;

  const months = Math.floor(days / 30.4375);
  if (months < 12) return `${months}mo ago`;

  const years = Math.floor(days / 365.25);
  return `${years}y ago`;
}

/**
 * Formats a future rate-limit reset epoch (ms) into a concise countdown string.
 */
export function formatResetCountdown(
  resetAtMs: number | null | undefined,
  nowMs: number = Date.now(),
): string {
  if (!resetAtMs || !Number.isFinite(resetAtMs)) return 'soon';
  const remainingMs = resetAtMs - nowMs;
  if (remainingMs <= 0) return 'now';
  const seconds = Math.ceil(remainingMs / 1000);
  if (seconds < 60) return `in ${seconds}s`;
  const minutes = Math.ceil(seconds / 60);
  if (minutes < 60) return `in ${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const remMins = minutes % 60;
  return remMins > 0 ? `in ${hours}h ${remMins}m` : `in ${hours}h`;
}

function escapeXml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function truncateText(text: string, maxLen: number): string {
  if (text.length <= maxLen) return text;
  return `${text.slice(0, Math.max(0, maxLen - 1)).trimEnd()}…`;
}

/**
 * Generates a GitHub-friendly Markdown summary snippet ready for READMEs or PRs.
 */
export function buildMarkdownSummary(
  analytics: ProfileAnalytics,
  options: { shareUrl?: string; source?: DataSource } = {},
): string {
  const { user, kpis, languages, health } = analytics;
  const displayName = user.name || user.login;
  const topLangs = languages
    .slice(0, 3)
    .map((l) => `${l.language} (${l.percentage}%)`)
    .join(', ');

  const safeUserUrl = sanitizeExternalUrl(user.html_url);
  const headingIdentity = safeUserUrl
    ? `[${displayName} (@${user.login})](${safeUserUrl})`
    : `${displayName} (@${user.login})`;

  const lines = [
    `### DevPulse Summary — ${headingIdentity}`,
    '',
    `- **Account Type:** ${user.type}`,
    `- **Profile Health:** **${health.overallScore}/100 (${health.grade})** — ${health.verdict}`,
    `- **Impact:** ${formatCompactNumber(kpis.totalStars)} stars · ${formatCompactNumber(kpis.totalForks)} forks · ${formatCompactNumber(user.followers)} followers`,
    `- **Repositories:** ${kpis.originalRepoCount} original (${kpis.forkedRepoCount} forked)`,
    `- **Top Languages:** ${topLangs || 'None detected'}`,
  ];

  if (kpis.mostStarredRepo) {
    const safeRepoUrl = sanitizeExternalUrl(kpis.mostStarredRepo.html_url);
    const repoLabel = safeRepoUrl
      ? `[${kpis.mostStarredRepo.name}](${safeRepoUrl})`
      : kpis.mostStarredRepo.name;
    lines.push(
      `- **Flagship Repo:** ${repoLabel} (${formatCompactNumber(kpis.mostStarredRepo.stargazers_count)} stars)`,
    );
  }

  if (options.source === 'demo' || options.source === 'demo-fallback') {
    lines.push(`- _Note: Generated from sample demo data._`);
  }

  if (options.shareUrl) {
    lines.push('', `View interactive report: ${options.shareUrl}`);
  }

  return lines.join('\n');
}

/**
 * Generates a structured JSON summary string for programmatic export.
 */
export function buildJsonSummary(
  analytics: ProfileAnalytics,
  options: { source?: DataSource; generatedAt?: string } = {},
): string {
  const { user, kpis, languages, health } = analytics;
  const payload = {
    generatedBy: 'DevPulse',
    generatedAt: options.generatedAt ?? new Date().toISOString(),
    source: options.source ?? 'live',
    profile: {
      login: user.login,
      name: user.name,
      type: user.type,
      url: user.html_url,
      followers: user.followers,
      publicRepos: user.public_repos,
    },
    metrics: {
      totalStars: kpis.totalStars,
      totalForks: kpis.totalForks,
      originalRepoCount: kpis.originalRepoCount,
      forkedRepoCount: kpis.forkedRepoCount,
      avgHealthScore: kpis.avgHealthScore,
      totalStarsPerMonth: kpis.totalStarsPerMonth,
      totalForksPerMonth: kpis.totalForksPerMonth,
    },
    health: {
      overallScore: health.overallScore,
      grade: health.grade,
      verdict: health.verdict,
      dimensions: health.dimensions.map((d) => ({
        id: d.id,
        label: d.label,
        points: d.points,
        maxPoints: d.maxPoints,
      })),
    },
    topLanguages: languages.slice(0, 5).map((l) => ({
      language: l.language,
      repoCount: l.repoCount,
      percentage: l.percentage,
    })),
    topRepo: kpis.mostStarredRepo
      ? {
          name: kpis.mostStarredRepo.full_name,
          url: kpis.mostStarredRepo.html_url,
          stars: kpis.mostStarredRepo.stargazers_count,
          forks: kpis.mostStarredRepo.forks_count,
          healthScore: kpis.mostStarredRepo.health.score,
        }
      : null,
  };

  return JSON.stringify(payload, null, 2);
}

/**
 * Generates a standalone, crisp 800×420 SVG summary card with properly escaped XML entities.
 */
export function buildShareSvg(
  analytics: ProfileAnalytics,
  options: { theme?: 'dark' | 'light'; source?: DataSource } = {},
): string {
  const { user, kpis, languages, health } = analytics;
  const isLight = options.theme === 'light';

  const bg = isLight ? '#f6f8fa' : '#0d1117';
  const card = isLight ? '#ffffff' : '#161b22';
  const border = isLight ? '#d0d7de' : '#30363d';
  const textPrimary = isLight ? '#1f2328' : '#f0f6fc';
  const textSecondary = isLight ? '#57606a' : '#9ca3af';
  const accent = isLight ? '#0969da' : '#38bdf8';
  const track = isLight ? '#eaeef2' : '#262e3a';
  const statBg = isLight ? '#f0f3f6' : '#1f2630';

  const gradeColor =
    health.overallScore >= 80
      ? isLight
        ? '#1a7f37'
        : '#22c55e'
      : health.overallScore >= 70
        ? accent
        : health.overallScore >= 60
          ? isLight
            ? '#9a6700'
            : '#f59e0b'
          : isLight
            ? '#cf222e'
            : '#f43f5e';

  const displayName = escapeXml(truncateText(user.name || user.login, 34));
  const handle = escapeXml(`@${user.login}`);
  const bio = escapeXml(truncateText(user.bio || `${user.type} on GitHub`, 74));
  const verdict = escapeXml(truncateText(health.verdict, 68));
  const sourceBadge =
    options.source === 'demo' || options.source === 'demo-fallback'
      ? 'SAMPLE DEMO DATA'
      : 'DEVPULSE SNAPSHOT';

  // Ring geometry
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.max(0, Math.min(100, health.overallScore)) / 100;
  const dashOffset = circumference * (1 - progress);

  // Stacked language bar (width 480)
  const barWidth = 480;
  const topLangs = languages.slice(0, 5);
  const totalPct = topLangs.reduce((sum, l) => sum + l.percentage, 0) || 1;
  let currentX = 48;
  const langSegments = topLangs
    .map((lang) => {
      const segW = Math.max(4, (lang.percentage / totalPct) * barWidth);
      const rect = `<rect x="${currentX.toFixed(1)}" y="302" width="${segW.toFixed(1)}" height="12" fill="${escapeXml(lang.color)}" />`;
      currentX += segW;
      return rect;
    })
    .join('\n    ');

  const legendItems = topLangs
    .slice(0, 4)
    .map((lang, idx) => {
      const lx = 48 + idx * 124;
      return `<g transform="translate(${lx}, 334)">
        <circle cx="5" cy="-4" r="4.5" fill="${escapeXml(lang.color)}" />
        <text x="15" y="0" fill="${textSecondary}" font-family="Inter,Segoe UI,Arial,sans-serif" font-size="12" font-weight="500">${escapeXml(truncateText(lang.language, 11))} ${lang.percentage}%</text>
      </g>`;
    })
    .join('\n    ');

  const flagshipText = kpis.mostStarredRepo
    ? `Flagship: ${escapeXml(truncateText(kpis.mostStarredRepo.name, 26))} (${formatCompactNumber(kpis.mostStarredRepo.stargazers_count)}★)`
    : 'No flagship repository yet';

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="800" height="420" viewBox="0 0 800 420" role="img" aria-label="DevPulse summary card for ${handle}">
  <rect width="800" height="420" fill="${bg}" />
  <rect x="20" y="20" width="760" height="380" rx="18" fill="${card}" stroke="${border}" stroke-width="1.5" />

  <!-- Header -->
  <path d="M48 58 H62 L69 44 L78 70 L86 52 L92 58 H106" stroke="${accent}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" fill="none" />
  <text x="118" y="63" fill="${textPrimary}" font-family="Inter,Segoe UI,Arial,sans-serif" font-size="18" font-weight="700">DevPulse</text>
  <rect x="596" y="43" width="152" height="26" rx="13" fill="${statBg}" stroke="${border}" />
  <text x="672" y="60" text-anchor="middle" fill="${textSecondary}" font-family="JetBrains Mono,monospace" font-size="10.5" font-weight="600">${sourceBadge}</text>

  <!-- Identity -->
  <text x="48" y="114" fill="${textPrimary}" font-family="Inter,Segoe UI,Arial,sans-serif" font-size="28" font-weight="700">${displayName}</text>
  <text x="48" y="138" fill="${accent}" font-family="JetBrains Mono,monospace" font-size="14" font-weight="500">${handle} · ${escapeXml(user.type)}</text>
  <text x="48" y="164" fill="${textSecondary}" font-family="Inter,Segoe UI,Arial,sans-serif" font-size="13.5">${bio}</text>

  <!-- Health Score Ring -->
  <g transform="translate(672, 160)">
    <circle cx="0" cy="0" r="${radius}" fill="none" stroke="${track}" stroke-width="9" />
    <circle cx="0" cy="0" r="${radius}" fill="none" stroke="${gradeColor}" stroke-width="9"
      stroke-linecap="round" stroke-dasharray="${circumference.toFixed(2)}" stroke-dashoffset="${dashOffset.toFixed(2)}"
      transform="rotate(-90)" />
    <text x="0" y="-2" text-anchor="middle" fill="${textPrimary}" font-family="JetBrains Mono,monospace" font-size="24" font-weight="700">${health.overallScore}</text>
    <text x="0" y="18" text-anchor="middle" fill="${gradeColor}" font-family="JetBrains Mono,monospace" font-size="12" font-weight="700">GRADE ${escapeXml(health.grade)}</text>
    <text x="0" y="66" text-anchor="middle" fill="${textSecondary}" font-family="Inter,Segoe UI,Arial,sans-serif" font-size="11.5" font-weight="600">PROFILE HEALTH</text>
  </g>

  <!-- Stats Grid -->
  <g transform="translate(48, 192)">
    <rect x="0" y="0" width="114" height="72" rx="10" fill="${statBg}" stroke="${border}" />
    <text x="14" y="24" fill="${textSecondary}" font-family="Inter,Segoe UI,Arial,sans-serif" font-size="11" font-weight="600">TOTAL STARS</text>
    <text x="14" y="54" fill="${textPrimary}" font-family="JetBrains Mono,monospace" font-size="22" font-weight="700">${formatCompactNumber(kpis.totalStars)}</text>

    <rect x="126" y="0" width="114" height="72" rx="10" fill="${statBg}" stroke="${border}" />
    <text x="140" y="24" fill="${textSecondary}" font-family="Inter,Segoe UI,Arial,sans-serif" font-size="11" font-weight="600">TOTAL FORKS</text>
    <text x="140" y="54" fill="${textPrimary}" font-family="JetBrains Mono,monospace" font-size="22" font-weight="700">${formatCompactNumber(kpis.totalForks)}</text>

    <rect x="252" y="0" width="114" height="72" rx="10" fill="${statBg}" stroke="${border}" />
    <text x="266" y="24" fill="${textSecondary}" font-family="Inter,Segoe UI,Arial,sans-serif" font-size="11" font-weight="600">ORIG. REPOS</text>
    <text x="266" y="54" fill="${textPrimary}" font-family="JetBrains Mono,monospace" font-size="22" font-weight="700">${formatCompactNumber(kpis.originalRepoCount)}</text>

    <rect x="378" y="0" width="114" height="72" rx="10" fill="${statBg}" stroke="${border}" />
    <text x="392" y="24" fill="${textSecondary}" font-family="Inter,Segoe UI,Arial,sans-serif" font-size="11" font-weight="600">FOLLOWERS</text>
    <text x="392" y="54" fill="${textPrimary}" font-family="JetBrains Mono,monospace" font-size="22" font-weight="700">${formatCompactNumber(user.followers)}</text>
  </g>

  <!-- Language Breakdown Bar -->
  <text x="48" y="292" fill="${textSecondary}" font-family="Inter,Segoe UI,Arial,sans-serif" font-size="11.5" font-weight="600">TOP LANGUAGES</text>
  <clipPath id="lang-clip">
    <rect x="48" y="302" width="${barWidth}" height="12" rx="6" />
  </clipPath>
  <rect x="48" y="302" width="${barWidth}" height="12" rx="6" fill="${track}" />
  <g clip-path="url(#lang-clip)">
    ${langSegments}
  </g>
  ${legendItems}

  <!-- Footer -->
  <line x1="48" y1="358" x2="752" y2="358" stroke="${border}" />
  <text x="48" y="381" fill="${textSecondary}" font-family="Inter,Segoe UI,Arial,sans-serif" font-size="11.5">${verdict}</text>
  <text x="752" y="381" text-anchor="end" fill="${accent}" font-family="JetBrains Mono,monospace" font-size="11.5" font-weight="600">${flagshipText}</text>
</svg>`;
}
