// ── Raw GitHub REST API v3 DTOs ───────────────────────────────────────────────

export type GitHubAccountType = 'User' | 'Organization';

export interface GitHubUserDto {
  login: string;
  id: number;
  avatar_url: string;
  html_url: string;
  type: GitHubAccountType;
  name: string | null;
  company: string | null;
  blog: string | null;
  location: string | null;
  email?: string | null;
  hireable?: boolean | null;
  bio: string | null;
  twitter_username: string | null;
  public_repos: number;
  public_gists: number;
  followers: number;
  following: number;
  created_at: string;
  updated_at: string;
}

export interface GitHubLicenseDto {
  key?: string;
  name: string;
  spdx_id: string | null;
  url?: string | null;
}

export interface GitHubRepoDto {
  id: number;
  name: string;
  full_name: string;
  html_url: string;
  description: string | null;
  fork: boolean;
  archived: boolean;
  disabled?: boolean;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  watchers_count: number;
  open_issues_count: number;
  has_issues?: boolean;
  has_wiki?: boolean;
  has_pages?: boolean;
  has_discussions?: boolean;
  topics?: string[];
  license: GitHubLicenseDto | null;
  homepage: string | null;
  default_branch: string;
  size: number;
  created_at: string;
  updated_at: string;
  pushed_at: string | null;
}

export interface GitHubEventDto {
  id: string;
  type: string;
  repo: {
    id?: number;
    name: string;
    url?: string;
  };
  created_at: string;
  public?: boolean;
  payload?: Record<string, unknown>;
}

// ── API Layer Metadata & Errors ──────────────────────────────────────────────

export interface RateLimitInfo {
  limit: number;
  remaining: number;
  used: number;
  resetAt: number; // Unix timestamp in ms
  resource?: string;
  retryAfterSeconds?: number;
}

export type DataSource = 'live' | 'cache' | 'demo' | 'demo-fallback';

export type ApiErrorCode =
  | 'NOT_FOUND'
  | 'RATE_LIMITED'
  | 'NETWORK_ERROR'
  | 'INVALID_USERNAME'
  | 'HTTP_ERROR';

export interface ApiError {
  code: ApiErrorCode;
  message: string;
  status?: number;
  rateLimit?: RateLimitInfo;
}

export interface GitHubProfilePayload {
  user: GitHubUserDto;
  repos: GitHubRepoDto[];
  events: GitHubEventDto[];
  source: DataSource;
  fetchedAt: number; // Unix timestamp in ms
  rateLimit: RateLimitInfo | null;
  truncatedRepos: boolean;
  totalPublicRepos: number;
  isStaleCache?: boolean;
  fallbackReason?: ApiError;
}

// ── Health Scoring Contracts ─────────────────────────────────────────────────

export type HealthGrade = 'A+' | 'A' | 'B' | 'C' | 'D' | 'F';

export interface HealthCriterion {
  id:
    | 'description'
    | 'topics'
    | 'license'
    | 'homepage'
    | 'recency'
    | 'engagement'
    | 'issues'
    | 'active';
  label: string;
  points: number;
  maxPoints: number;
  status: 'pass' | 'partial' | 'miss';
  reason: string;
}

export interface HealthDimensionScore {
  id: 'completeness' | 'originality' | 'activity' | 'documentation' | 'community';
  label: string;
  points: number;
  maxPoints: number;
  score: number; // Normalized 0–100 percentage for progress bars
  description: string;
}

export interface RepoHealth {
  score: number; // 0–100 integer
  grade: HealthGrade;
  criteria: HealthCriterion[];
  reasons: string[]; // Short summary flags for tooltips/badges
}

export interface ProfileHealthSummary {
  overallScore: number; // 0–100 integer
  grade: HealthGrade;
  verdict: string;
  dimensions: HealthDimensionScore[];
  tips: string[]; // Prioritized actionable recommendations (max 5)
}

// ── Normalized Analytics Contracts ───────────────────────────────────────────

export type LanguageMode = 'count' | 'size';

export interface EnrichedRepo extends GitHubRepoDto {
  health: RepoHealth;
  primaryLanguage: string; // 'Unspecified' when language is null
  isActive: boolean; // pushed within last 180 days & not archived/disabled
  ageMonths: number; // clamped >= 1
  starsPerMonth: number;
  forksPerMonth: number;
}

export interface LanguageStat {
  language: string;
  repoCount: number;
  totalSizeKb: number;
  percentage: number; // 0–100, 1 decimal
  totalStars: number;
  color: string;
}

export interface VelocityStat {
  repoId: number;
  name: string;
  fullName: string;
  htmlUrl: string;
  language: string;
  languageColor: string;
  stars: number;
  forks: number;
  ageMonths: number;
  starsPerMonth: number;
  forksPerMonth: number;
}

export interface ActivityMonthBucket {
  monthKey: string; // e.g. '2026-12'
  label: string; // e.g. 'Dec'
  pushedRepoCount: number;
  eventCount: number;
}

export interface EventTypeCount {
  type: string;
  label: string;
  count: number;
}

export interface KpiMetrics {
  totalStars: number;
  totalForks: number;
  originalRepoCount: number;
  forkedRepoCount: number;
  archivedRepoCount: number;
  totalRepoCount: number;
  avgStarsPerOriginal: number;
  forkToStarRatio: number;
  avgHealthScore: number;
  avgHealthGrade: HealthGrade;
  totalStarsPerMonth: number;
  totalForksPerMonth: number;
  topLanguage: LanguageStat | null;
  mostStarredRepo: EnrichedRepo | null;
}

export interface ProfileAnalytics {
  user: GitHubUserDto;
  repos: EnrichedRepo[];
  kpis: KpiMetrics;
  languages: LanguageStat[];
  languageSourceCount: number;
  languageMode: LanguageMode;
  includeForksInLanguages: boolean;
  topReposByStars: EnrichedRepo[];
  topReposByForks: EnrichedRepo[];
  topReposByVelocity: VelocityStat[];
  activityTimeline: ActivityMonthBucket[];
  eventBreakdown: Record<string, number>;
  eventTypeList: EventTypeCount[];
  totalEventsCount: number;
  health: ProfileHealthSummary;
}

// ── UI Filter / View Contracts ───────────────────────────────────────────────

export type RepoFilterKind = 'all' | 'original' | 'fork' | 'active' | 'archived';
export type RepoSortKey = 'stars' | 'forks' | 'updated' | 'health' | 'name' | 'velocity';
export type SortDirection = 'asc' | 'desc';
export type RepoViewMode = 'table' | 'grid';
export type ThemeMode = 'dark' | 'light';

// ── Demo Profile Descriptor ──────────────────────────────────────────────────

export interface DemoProfileEntry {
  username: string;
  label: string;
  tagline: string;
  user: GitHubUserDto;
  repos: GitHubRepoDto[];
  events: GitHubEventDto[];
}
