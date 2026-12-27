import type {
  EnrichedRepo,
  GitHubEventDto,
  GitHubRepoDto,
  GitHubUserDto,
  HealthCriterion,
  HealthDimensionScore,
  HealthGrade,
  ProfileHealthSummary,
  RepoHealth,
} from '../types/github';

const MS_PER_DAY = 1000 * 60 * 60 * 24;

export function gradeFromScore(score: number): HealthGrade {
  const s = Math.max(0, Math.min(100, Math.round(score)));
  if (s >= 90) return 'A+';
  if (s >= 80) return 'A';
  if (s >= 70) return 'B';
  if (s >= 60) return 'C';
  if (s >= 45) return 'D';
  return 'F';
}

function criterionStatus(points: number, maxPoints: number): 'pass' | 'partial' | 'miss' {
  if (points >= maxPoints) return 'pass';
  if (points > 0) return 'partial';
  return 'miss';
}

function daysSince(isoDate: string | null | undefined, nowMs: number): number | null {
  if (!isoDate) return null;
  const parsed = Date.parse(isoDate);
  if (!Number.isFinite(parsed)) return null;
  return Math.max(0, (nowMs - parsed) / MS_PER_DAY);
}

/**
 * Deterministic 8-criteria repository health score (0–100).
 * Safely guards all nullable GitHub REST API fields.
 */
export function scoreRepoHealth(
  repo: GitHubRepoDto,
  nowMs: number = Date.now(),
): RepoHealth {
  const criteria: HealthCriterion[] = [];

  // 1. Description present (15 pts)
  const descLen = repo.description?.trim().length ?? 0;
  const descPoints = descLen >= 10 ? 15 : descLen > 0 ? 8 : 0;
  criteria.push({
    id: 'description',
    label: 'Description',
    points: descPoints,
    maxPoints: 15,
    status: criterionStatus(descPoints, 15),
    reason:
      descPoints === 15
        ? 'Clear description provided'
        : descPoints === 8
          ? 'Short description (10+ chars recommended)'
          : 'Missing repository description',
  });

  // 2. Topics tagged (10 pts)
  const topicCount = Array.isArray(repo.topics) ? repo.topics.length : 0;
  const topicPoints = Math.min(10, topicCount * 3);
  criteria.push({
    id: 'topics',
    label: 'Topics',
    points: topicPoints,
    maxPoints: 10,
    status: criterionStatus(topicPoints, 10),
    reason:
      topicPoints === 10
        ? `${topicCount} topics tagged`
        : topicCount > 0
          ? `${topicCount} topic${topicCount === 1 ? '' : 's'} (4+ recommended)`
          : 'No discovery topics tagged',
  });

  // 3. License present (15 pts)
  const spdx = repo.license?.spdx_id?.trim() ?? '';
  const hasSpdx = spdx.length > 0 && spdx !== 'NOASSERTION';
  const licensePoints = hasSpdx ? 15 : repo.license ? 10 : 0;
  criteria.push({
    id: 'license',
    label: 'License',
    points: licensePoints,
    maxPoints: 15,
    status: criterionStatus(licensePoints, 15),
    reason: hasSpdx
      ? `Licensed under ${spdx}`
      : repo.license
        ? `Custom license (${repo.license.name})`
        : 'No open-source license detected',
  });

  // 4. Homepage / Docs link (10 pts)
  const hasHomepage = (repo.homepage?.trim().length ?? 0) > 0;
  const homepagePoints = hasHomepage ? 10 : repo.has_pages ? 8 : repo.has_wiki ? 5 : 0;
  criteria.push({
    id: 'homepage',
    label: 'Homepage / Docs',
    points: homepagePoints,
    maxPoints: 10,
    status: criterionStatus(homepagePoints, 10),
    reason: hasHomepage
      ? 'Homepage or docs link configured'
      : repo.has_pages
        ? 'GitHub Pages enabled'
        : repo.has_wiki
          ? 'Wiki enabled (homepage link recommended)'
          : 'No homepage, Pages, or wiki link',
  });

  // 5. Recent push activity (20 pts)
  const pushAge = daysSince(repo.pushed_at, nowMs);
  let recencyPoints = 0;
  let recencyReason = 'No push timestamp recorded';
  if (pushAge !== null) {
    if (pushAge <= 30) {
      recencyPoints = 20;
      recencyReason = 'Pushed within the last 30 days';
    } else if (pushAge <= 90) {
      recencyPoints = 16;
      recencyReason = 'Pushed within the last 90 days';
    } else if (pushAge <= 180) {
      recencyPoints = 12;
      recencyReason = 'Pushed within the last 6 months';
    } else if (pushAge <= 365) {
      recencyPoints = 8;
      recencyReason = 'Pushed within the last year';
    } else if (pushAge <= 730) {
      recencyPoints = 4;
      recencyReason = 'Pushed 1–2 years ago';
    } else {
      recencyPoints = 0;
      recencyReason = 'Inactive for more than 2 years';
    }
  }
  criteria.push({
    id: 'recency',
    label: 'Recent Activity',
    points: recencyPoints,
    maxPoints: 20,
    status: criterionStatus(recencyPoints, 20),
    reason: recencyReason,
  });

  // 6. Star & fork engagement (15 pts, log-scaled)
  const stars = Math.max(0, repo.stargazers_count || 0);
  const forks = Math.max(0, repo.forks_count || 0);
  const engagementPoints = Math.min(15, Math.round(Math.log10(1 + stars + forks * 2) * 5));
  criteria.push({
    id: 'engagement',
    label: 'Community Engagement',
    points: engagementPoints,
    maxPoints: 15,
    status: criterionStatus(engagementPoints, 15),
    reason:
      stars + forks === 0
        ? 'No stars or forks yet'
        : `${stars} stars, ${forks} forks`,
  });

  // 7. Issues hygiene / ratio (10 pts)
  const hasIssues = repo.has_issues ?? true;
  const openIssues = Math.max(0, repo.open_issues_count || 0);
  let issuesPoints = 5;
  let issuesReason = 'Issues tracker disabled';
  if (hasIssues) {
    if (openIssues === 0) {
      issuesPoints = 8;
      issuesReason = 'Zero open issues/PRs';
    } else {
      const ratio = openIssues / Math.max(1, stars + forks + 5);
      if (ratio <= 0.1) {
        issuesPoints = 10;
        issuesReason = 'Healthy open issue ratio';
      } else if (ratio <= 0.3) {
        issuesPoints = 7;
        issuesReason = 'Moderate open issue backlog';
      } else if (ratio <= 0.7) {
        issuesPoints = 4;
        issuesReason = 'Elevated open issues relative to traction';
      } else {
        issuesPoints = 2;
        issuesReason = 'High open issue backlog';
      }
    }
  }
  criteria.push({
    id: 'issues',
    label: 'Issues Hygiene',
    points: issuesPoints,
    maxPoints: 10,
    status: criterionStatus(issuesPoints, 10),
    reason: issuesReason,
  });

  // 8. Active (non-archived, non-disabled) (5 pts)
  const isNotArchived = !repo.archived && !repo.disabled;
  const activePoints = isNotArchived ? 5 : 0;
  criteria.push({
    id: 'active',
    label: 'Active Status',
    points: activePoints,
    maxPoints: 5,
    status: criterionStatus(activePoints, 5),
    reason: repo.archived
      ? 'Repository is archived (read-only)'
      : repo.disabled
        ? 'Repository is disabled'
        : 'Actively available',
  });

  const rawScore = criteria.reduce((sum, item) => sum + item.points, 0);
  const score = Math.max(0, Math.min(100, Math.round(rawScore)));
  const grade = gradeFromScore(score);

  const reasons: string[] = [];
  if (descPoints === 0) reasons.push('Missing description');
  if (licensePoints === 0) reasons.push('No license');
  if (topicCount === 0) reasons.push('No topics');
  if (homepagePoints === 0) reasons.push('No homepage/docs');
  if (repo.archived) reasons.push('Archived');
  if (recencyPoints >= 16) reasons.push('Recently updated');
  if (recencyPoints <= 4) reasons.push('Stale activity');
  if (reasons.length === 0) reasons.push('Well-maintained repository');

  return { score, grade, criteria, reasons };
}

function verdictFromScore(score: number): string {
  if (score >= 90) return 'Standout profile with exemplary maintenance and documentation.';
  if (score >= 80) return 'Strong, active profile ready to impress recruiters and collaborators.';
  if (score >= 70) return 'Solid foundation with a few quick documentation wins available.';
  if (score >= 60) return 'Healthy potential — refreshing key repos and metadata will boost visibility.';
  if (score >= 45) return 'Early or quiet profile with room to improve discoverability.';
  return 'Minimal public signals yet — start with profile metadata and core repositories.';
}

/**
 * Deterministic 5-pillar profile health summary (0–100), User vs Organization aware.
 */
export function scoreProfileHealth(
  user: GitHubUserDto,
  repos: EnrichedRepo[],
  events: GitHubEventDto[],
  nowMs: number = Date.now(),
): ProfileHealthSummary {
  const isOrg = user.type === 'Organization';
  const originalRepos = repos.filter((r) => !r.fork);
  const totalRepos = repos.length;

  // Pillar 1: Profile Completeness (20 pts)
  let completenessPoints = 0;
  if (isOrg) {
    if (user.name?.trim()) completenessPoints += 5;
    if (user.bio?.trim()) completenessPoints += 5;
    if (user.avatar_url?.trim()) completenessPoints += 2;
    if (user.location?.trim()) completenessPoints += 4;
    if (user.blog?.trim()) completenessPoints += 4;
  } else {
    if (user.name?.trim()) completenessPoints += 4;
    if (user.bio?.trim()) completenessPoints += 5;
    if (user.avatar_url?.trim()) completenessPoints += 2;
    if (user.location?.trim()) completenessPoints += 3;
    if (user.blog?.trim()) completenessPoints += 3;
    if (
      user.company?.trim() ||
      user.email?.trim() ||
      user.twitter_username?.trim()
    ) {
      completenessPoints += 3;
    }
  }
  completenessPoints = Math.min(20, completenessPoints);

  // Pillar 2: Original vs Forked Ratio (20 pts)
  const originalityPoints =
    totalRepos === 0 ? 0 : Math.round((originalRepos.length / totalRepos) * 20);

  // Pillar 3: Recent Activity (20 pts)
  const active90dCount = originalRepos.filter((repo) => {
    const age = daysSince(repo.pushed_at, nowMs);
    return age !== null && age <= 90;
  }).length;
  const activeRepos90dRatio =
    originalRepos.length === 0 ? 0 : active90dCount / originalRepos.length;
  const recencyPart = Math.min(12, Math.round(activeRepos90dRatio * 24));
  const eventsPart = Math.min(8, Math.round(Math.log10(1 + events.length) * 4));
  const activityPoints = Math.min(20, recencyPart + eventsPart);

  // Pillar 4: Documentation & Repo Health (20 pts)
  const topOriginals = [...originalRepos]
    .sort((a, b) => b.stargazers_count - a.stargazers_count)
    .slice(0, 20);
  const avgTopHealth =
    topOriginals.length === 0
      ? 0
      : topOriginals.reduce((sum, r) => sum + r.health.score, 0) / topOriginals.length;
  const documentationPoints = Math.round((avgTopHealth / 100) * 20);

  // Pillar 5: Community Reach (20 pts)
  const totalStars = originalRepos.reduce(
    (sum, r) => sum + Math.max(0, r.stargazers_count || 0),
    0,
  );
  const totalForks = originalRepos.reduce(
    (sum, r) => sum + Math.max(0, r.forks_count || 0),
    0,
  );
  const followers = Math.max(0, user.followers || 0);
  const starsPart = Math.min(10, Math.round(Math.log10(1 + totalStars) * 3));
  const followersPart = Math.min(6, Math.round(Math.log10(1 + followers) * 2));
  const forksPart = Math.min(4, Math.round(Math.log10(1 + totalForks) * 2));
  const communityPoints = Math.min(20, starsPart + followersPart + forksPart);

  const dimensions: HealthDimensionScore[] = [
    {
      id: 'completeness',
      label: 'Profile Completeness',
      points: completenessPoints,
      maxPoints: 20,
      score: Math.round((completenessPoints / 20) * 100),
      description: isOrg
        ? 'Organization name, description, avatar, location, and website.'
        : 'Display name, bio, avatar, location, blog, and contact links.',
    },
    {
      id: 'originality',
      label: 'Original vs Forked',
      points: originalityPoints,
      maxPoints: 20,
      score: Math.round((originalityPoints / 20) * 100),
      description: 'Share of public repositories that are original rather than forks.',
    },
    {
      id: 'activity',
      label: 'Recent Activity',
      points: activityPoints,
      maxPoints: 20,
      score: Math.round((activityPoints / 20) * 100),
      description: 'Repos pushed in the last 90 days combined with 30-day public events.',
    },
    {
      id: 'documentation',
      label: 'Docs & Repo Health',
      points: documentationPoints,
      maxPoints: 20,
      score: Math.round((documentationPoints / 20) * 100),
      description: 'Average Repo Health Score across up to 20 top original repositories.',
    },
    {
      id: 'community',
      label: 'Community Reach',
      points: communityPoints,
      maxPoints: 20,
      score: Math.round((communityPoints / 20) * 100),
      description: 'Log-scaled reach across stars, followers, and forks.',
    },
  ];

  const overallScore = Math.max(
    0,
    Math.min(
      100,
      dimensions.reduce((sum, dim) => sum + dim.points, 0),
    ),
  );
  const grade = gradeFromScore(overallScore);

  // Build prioritized actionable tips (max 5)
  const tips: string[] = [];

  if (!user.bio?.trim()) {
    tips.push(
      isOrg
        ? 'Add an organization description so visitors immediately understand your mission.'
        : 'Add a concise bio to your GitHub profile summarizing what you build.',
    );
  }
  if (!user.blog?.trim() || !user.location?.trim()) {
    tips.push('Complete your profile website and location links to strengthen credibility.');
  }

  const missingDescCount = originalRepos.filter(
    (r) => !r.archived && (!r.description || r.description.trim().length < 10),
  ).length;
  if (missingDescCount > 0) {
    tips.push(
      `Add clear descriptions (10+ chars) to ${missingDescCount} original ${missingDescCount === 1 ? 'repo' : 'repos'}.`,
    );
  }

  const missingLicenseCount = originalRepos.filter(
    (r) => !r.archived && !r.license,
  ).length;
  if (missingLicenseCount > 0) {
    tips.push(
      `Add an open-source license (e.g., MIT) to ${missingLicenseCount} un-licensed ${missingLicenseCount === 1 ? 'repo' : 'repos'}.`,
    );
  }

  const missingTopicsCount = originalRepos.filter(
    (r) => !r.archived && (!r.topics || r.topics.length === 0),
  ).length;
  if (missingTopicsCount > 0) {
    tips.push(
      `Tag topics on ${missingTopicsCount} ${missingTopicsCount === 1 ? 'repo' : 'repos'} to improve GitHub discoverability.`,
    );
  }

  if (totalRepos === 0) {
    tips.push('Publish your first original repository with a README and license.');
  } else if (originalRepos.length === 0) {
    tips.push('Ship an original project to complement your forked repositories.');
  } else if (active90dCount === 0) {
    tips.push('Push updates or archive older projects to keep your profile looking active.');
  }

  const finalTips = tips.slice(0, 5);
  if (finalTips.length === 0) {
    finalTips.push('Profile looks great — keep shipping and maintaining your flagship repos.');
  }

  return {
    overallScore,
    grade,
    verdict: verdictFromScore(overallScore),
    dimensions,
    tips: finalTips,
  };
}
