import type {
  ActivityMonthBucket,
  EnrichedRepo,
  EventTypeCount,
  GitHubEventDto,
  GitHubRepoDto,
  GitHubUserDto,
  KpiMetrics,
  LanguageMode,
  LanguageStat,
  ProfileAnalytics,
  VelocityStat,
} from '../types/github';
import { gradeFromScore, scoreProfileHealth, scoreRepoHealth } from './healthScore';

const MS_PER_DAY = 1000 * 60 * 60 * 24;
const MS_PER_MONTH = MS_PER_DAY * 30.4375;

/** Standard GitHub Linguist palette for top languages */
export const LANGUAGE_COLORS: Record<string, string> = {
  TypeScript: '#3178c6',
  JavaScript: '#f1e05a',
  Python: '#3572A5',
  Rust: '#dea584',
  Go: '#00ADD8',
  Java: '#b07219',
  'C++': '#f34b7d',
  C: '#555555',
  'C#': '#178600',
  Ruby: '#701516',
  Swift: '#F05138',
  Kotlin: '#A97BFF',
  HTML: '#e34c26',
  CSS: '#563d7c',
  SCSS: '#c6538c',
  Shell: '#89e051',
  Vue: '#41b883',
  Svelte: '#ff3e00',
  Dart: '#00B4AB',
  PHP: '#4F5D95',
  'Jupyter Notebook': '#DA5B0B',
  Dockerfile: '#384d54',
  HCL: '#844FBA',
  Lua: '#000080',
  Elixir: '#6e4a7e',
  Zig: '#ec915c',
  Other: '#8b949e',
  Unspecified: '#6e7681',
};

export function getLanguageColor(language: string | null | undefined): string {
  if (!language) return LANGUAGE_COLORS.Unspecified ?? '#6e7681';
  return LANGUAGE_COLORS[language] ?? LANGUAGE_COLORS.Other ?? '#8b949e';
}

const EVENT_TYPE_LABELS: Record<string, string> = {
  PushEvent: 'Pushes',
  PullRequestEvent: 'Pull Requests',
  PullRequestReviewEvent: 'Code Reviews',
  PullRequestReviewCommentEvent: 'Review Comments',
  IssuesEvent: 'Issues',
  IssueCommentEvent: 'Issue Comments',
  WatchEvent: 'Stars',
  ForkEvent: 'Forks',
  CreateEvent: 'Created',
  DeleteEvent: 'Deleted',
  ReleaseEvent: 'Releases',
  PublicEvent: 'Open Sourced',
  CommitCommentEvent: 'Commit Comments',
  GollumEvent: 'Wiki Updates',
};

export function getEventTypeLabel(type: string): string {
  return EVENT_TYPE_LABELS[type] ?? type.replace(/Event$/, '');
}

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

function computeAgeMonths(createdAt: string, nowMs: number): number {
  const createdMs = Date.parse(createdAt);
  if (!Number.isFinite(createdMs)) return 1;
  return Math.max(1, (nowMs - createdMs) / MS_PER_MONTH);
}

function buildMonthKey(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function buildActivityTimeline(
  repos: EnrichedRepo[],
  events: GitHubEventDto[],
  nowMs: number,
): ActivityMonthBucket[] {
  const anchor = new Date(nowMs);
  const buckets: ActivityMonthBucket[] = [];
  const bucketMap = new Map<string, ActivityMonthBucket>();

  // Last 12 calendar months including current UTC month
  for (let i = 11; i >= 0; i--) {
    const d = new Date(Date.UTC(anchor.getUTCFullYear(), anchor.getUTCMonth() - i, 1));
    const monthKey = buildMonthKey(d);
    const label = SHORT_MONTHS[d.getUTCMonth()] ?? monthKey;
    const bucket: ActivityMonthBucket = {
      monthKey,
      label,
      pushedRepoCount: 0,
      eventCount: 0,
    };
    buckets.push(bucket);
    bucketMap.set(monthKey, bucket);
  }

  for (const repo of repos) {
    if (!repo.pushed_at) continue;
    const ms = Date.parse(repo.pushed_at);
    if (!Number.isFinite(ms)) continue;
    const key = buildMonthKey(new Date(ms));
    const bucket = bucketMap.get(key);
    if (bucket) {
      bucket.pushedRepoCount += 1;
    }
  }

  for (const event of events) {
    const ms = Date.parse(event.created_at);
    if (!Number.isFinite(ms)) continue;
    const key = buildMonthKey(new Date(ms));
    const bucket = bucketMap.get(key);
    if (bucket) {
      bucket.eventCount += 1;
    }
  }

  return buckets;
}

function buildLanguageBreakdown(
  repos: EnrichedRepo[],
  mode: LanguageMode,
  includeForks: boolean,
): { languages: LanguageStat[]; sourceCount: number } {
  const candidateRepos = includeForks
    ? repos
    : repos.filter((r) => !r.fork && !r.archived);

  // Exclude null languages from primary share calculation, unless ALL repos lack language
  const withLanguage = candidateRepos.filter((r) => r.language && r.language.trim().length > 0);
  if (withLanguage.length === 0) {
    return { languages: [], sourceCount: candidateRepos.length };
  }

  const map = new Map<
    string,
    { language: string; repoCount: number; totalSizeKb: number; totalStars: number }
  >();

  for (const repo of withLanguage) {
    const lang = repo.language as string;
    const existing = map.get(lang);
    const size = Math.max(0, repo.size || 0);
    const stars = Math.max(0, repo.stargazers_count || 0);
    if (existing) {
      existing.repoCount += 1;
      existing.totalSizeKb += size;
      existing.totalStars += stars;
    } else {
      map.set(lang, {
        language: lang,
        repoCount: 1,
        totalSizeKb: size,
        totalStars: stars,
      });
    }
  }

  const rawEntries = [...map.values()];
  const totalCount = rawEntries.reduce((sum, e) => sum + e.repoCount, 0);
  const totalSize = rawEntries.reduce((sum, e) => sum + e.totalSizeKb, 0);
  const useSize = mode === 'size' && totalSize > 0;
  const denominator = useSize ? totalSize : totalCount;

  rawEntries.sort((a, b) => {
    const metricDiff = useSize
      ? b.totalSizeKb - a.totalSizeKb
      : b.repoCount - a.repoCount;
    if (metricDiff !== 0) return metricDiff;
    if (b.totalStars !== a.totalStars) return b.totalStars - a.totalStars;
    return a.language.localeCompare(b.language);
  });

  // Top 6 individually; group rest into 'Other'
  const topEntries = rawEntries.slice(0, 6);
  const remaining = rawEntries.slice(6);

  const grouped = [...topEntries];
  if (remaining.length > 0) {
    grouped.push({
      language: 'Other',
      repoCount: remaining.reduce((sum, e) => sum + e.repoCount, 0),
      totalSizeKb: remaining.reduce((sum, e) => sum + e.totalSizeKb, 0),
      totalStars: remaining.reduce((sum, e) => sum + e.totalStars, 0),
    });
  }

  const languages: LanguageStat[] = grouped.map((entry) => {
    const numerator = useSize ? entry.totalSizeKb : entry.repoCount;
    const percentage = denominator > 0 ? roundTo((numerator / denominator) * 100, 1) : 0;
    return {
      language: entry.language,
      repoCount: entry.repoCount,
      totalSizeKb: entry.totalSizeKb,
      percentage,
      totalStars: entry.totalStars,
      color: getLanguageColor(entry.language),
    };
  });

  return { languages, sourceCount: candidateRepos.length };
}

export interface AnalyticsOptions {
  nowMs?: number;
  includeForksInLanguages?: boolean;
  languageMode?: LanguageMode;
}

/**
 * Pure deterministic analytics transformer turning GitHub DTOs into full dashboard state.
 */
export function computeProfileAnalytics(
  user: GitHubUserDto,
  repos: GitHubRepoDto[],
  events: GitHubEventDto[],
  options: AnalyticsOptions = {},
): ProfileAnalytics {
  const nowMs = options.nowMs ?? Date.now();
  const includeForksInLanguages = options.includeForksInLanguages ?? false;
  const languageMode: LanguageMode = options.languageMode ?? 'count';

  const enrichedRepos: EnrichedRepo[] = repos.map((repo) => {
    const health = scoreRepoHealth(repo, nowMs);
    const ageMonths = computeAgeMonths(repo.created_at, nowMs);
    const stars = Math.max(0, repo.stargazers_count || 0);
    const forks = Math.max(0, repo.forks_count || 0);
    const pushedMs = repo.pushed_at ? Date.parse(repo.pushed_at) : NaN;
    const daysSincePush = Number.isFinite(pushedMs) ? (nowMs - pushedMs) / MS_PER_DAY : Infinity;

    return {
      ...repo,
      health,
      primaryLanguage: repo.language?.trim() || 'Unspecified',
      isActive: !repo.archived && !repo.disabled && daysSincePush <= 180,
      ageMonths: roundTo(ageMonths, 1),
      starsPerMonth: roundTo(stars / ageMonths, 2),
      forksPerMonth: roundTo(forks / ageMonths, 2),
    };
  });

  const originalRepos = enrichedRepos.filter((r) => !r.fork);
  const forkedRepoCount = enrichedRepos.length - originalRepos.length;
  const archivedRepoCount = enrichedRepos.filter((r) => r.archived).length;

  const totalStars = originalRepos.reduce((sum, r) => sum + Math.max(0, r.stargazers_count || 0), 0);
  const totalForks = originalRepos.reduce((sum, r) => sum + Math.max(0, r.forks_count || 0), 0);
  const avgStarsPerOriginal =
    originalRepos.length > 0 ? roundTo(totalStars / originalRepos.length, 1) : 0;
  const forkToStarRatio = totalStars > 0 ? roundTo(totalForks / totalStars, 2) : 0;

  const avgHealthScore =
    originalRepos.length > 0
      ? Math.round(
          originalRepos.reduce((sum, r) => sum + r.health.score, 0) / originalRepos.length,
        )
      : enrichedRepos.length > 0
        ? Math.round(
            enrichedRepos.reduce((sum, r) => sum + r.health.score, 0) / enrichedRepos.length,
          )
        : 0;

  const totalStarsPerMonth = roundTo(
    originalRepos.reduce((sum, r) => sum + r.starsPerMonth, 0),
    2,
  );
  const totalForksPerMonth = roundTo(
    originalRepos.reduce((sum, r) => sum + r.forksPerMonth, 0),
    2,
  );

  const { languages, sourceCount: languageSourceCount } = buildLanguageBreakdown(
    enrichedRepos,
    languageMode,
    includeForksInLanguages,
  );

  const topReposByStars = [...originalRepos]
    .sort((a, b) => {
      if (b.stargazers_count !== a.stargazers_count) {
        return b.stargazers_count - a.stargazers_count;
      }
      if (b.forks_count !== a.forks_count) {
        return b.forks_count - a.forks_count;
      }
      return a.name.localeCompare(b.name);
    })
    .slice(0, 8);

  const topReposByForks = [...originalRepos]
    .sort((a, b) => {
      if (b.forks_count !== a.forks_count) {
        return b.forks_count - a.forks_count;
      }
      if (b.stargazers_count !== a.stargazers_count) {
        return b.stargazers_count - a.stargazers_count;
      }
      return a.name.localeCompare(b.name);
    })
    .slice(0, 8);

  const topReposByVelocity: VelocityStat[] = [...originalRepos]
    .sort((a, b) => {
      if (b.starsPerMonth !== a.starsPerMonth) {
        return b.starsPerMonth - a.starsPerMonth;
      }
      if (b.forksPerMonth !== a.forksPerMonth) {
        return b.forksPerMonth - a.forksPerMonth;
      }
      return a.name.localeCompare(b.name);
    })
    .slice(0, 8)
    .map((repo) => ({
      repoId: repo.id,
      name: repo.name,
      fullName: repo.full_name,
      htmlUrl: repo.html_url,
      language: repo.primaryLanguage,
      languageColor: getLanguageColor(repo.language),
      stars: repo.stargazers_count,
      forks: repo.forks_count,
      ageMonths: repo.ageMonths,
      starsPerMonth: repo.starsPerMonth,
      forksPerMonth: repo.forksPerMonth,
    }));

  const eventBreakdown: Record<string, number> = {};
  for (const event of events) {
    eventBreakdown[event.type] = (eventBreakdown[event.type] ?? 0) + 1;
  }

  const eventTypeList: EventTypeCount[] = Object.entries(eventBreakdown)
    .map(([type, count]) => ({
      type,
      label: getEventTypeLabel(type),
      count,
    }))
    .sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      return a.label.localeCompare(b.label);
    });

  const activityTimeline = buildActivityTimeline(enrichedRepos, events, nowMs);
  const health = scoreProfileHealth(user, enrichedRepos, events, nowMs);

  const kpis: KpiMetrics = {
    totalStars,
    totalForks,
    originalRepoCount: originalRepos.length,
    forkedRepoCount,
    archivedRepoCount,
    totalRepoCount: enrichedRepos.length,
    avgStarsPerOriginal,
    forkToStarRatio,
    avgHealthScore,
    avgHealthGrade: gradeFromScore(avgHealthScore),
    totalStarsPerMonth,
    totalForksPerMonth,
    topLanguage: languages[0] ?? null,
    mostStarredRepo: topReposByStars[0] ?? null,
  };

  return {
    user,
    repos: enrichedRepos,
    kpis,
    languages,
    languageSourceCount,
    languageMode,
    includeForksInLanguages,
    topReposByStars,
    topReposByForks,
    topReposByVelocity,
    activityTimeline,
    eventBreakdown,
    eventTypeList,
    totalEventsCount: events.length,
    health,
  };
}
