import { useState } from 'react';
import {
  Building2,
  Calendar,
  ExternalLink,
  Globe,
  MapPin,
  User as UserIcon,
  Users,
} from 'lucide-react';
import { formatCompactNumber } from '../../lib/format';
import { sanitizeExternalUrl } from '../../lib/url';
import type { GitHubUserDto } from '../../types/github';

export interface ProfileOverviewCardProps {
  user: GitHubUserDto;
}

function getInitials(name: string | null, login: string): string {
  const source = (name || login).trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2 && parts[0] && parts[1]) {
    return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

function formatJoinedDate(isoDate: string): string {
  const ms = Date.parse(isoDate);
  if (!Number.isFinite(ms)) return 'Unknown';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(ms));
}

function displayHostname(urlString: string): string {
  try {
    const parsed = new URL(urlString);
    return parsed.hostname.replace(/^www\./, '');
  } catch {
    return urlString;
  }
}

export function ProfileOverviewCard({ user }: ProfileOverviewCardProps) {
  const [failedAvatarUrl, setFailedAvatarUrl] = useState<string | null>(null);
  const imgFailed = failedAvatarUrl === user.avatar_url;

  const safeBlogUrl = sanitizeExternalUrl(user.blog);
  const safeGitHubUrl = sanitizeExternalUrl(user.html_url);
  const twitterHandle = user.twitter_username?.replace(/^@/, '').trim();
  const safeTwitterUrl = twitterHandle
    ? sanitizeExternalUrl(`https://x.com/${encodeURIComponent(twitterHandle)}`)
    : null;
  const isOrg = user.type === 'Organization';

  return (
    <section
      aria-labelledby="profile-overview-heading"
      className="dp-surface p-5 sm:p-6 dp-fade-in"
    >
      <div className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-3 sm:flex sm:items-start sm:gap-5">
        {/* Avatar */}
        <div className="shrink-0">
          {!imgFailed && user.avatar_url ? (
            <img
              src={user.avatar_url}
              alt={`${user.name || user.login}'s avatar`}
              onError={() => setFailedAvatarUrl(user.avatar_url)}
              className="h-16 w-16 shrink-0 rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] object-cover sm:h-20 sm:w-20"
            />
          ) : (
            <div
              aria-hidden="true"
              className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[var(--radius-lg)] border border-[var(--border-strong)] bg-[var(--bg-elevated)] font-mono-data text-lg font-semibold text-[var(--text-primary)] sm:h-20 sm:w-20 sm:text-xl"
            >
              {getInitials(user.name, user.login)}
            </div>
          )}
        </div>

        {/* Identity & Bio (display:contents on mobile so header row sits beside avatar while bio spans full width) */}
        <div className="contents sm:block sm:min-w-0 sm:flex-1">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
              <h1
                id="profile-overview-heading"
                className="text-xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-2xl"
              >
                {user.name || user.login}
              </h1>
              <span className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-0.5 font-mono-data text-[10px] font-medium uppercase tracking-wider text-[var(--text-secondary)]">
                {isOrg ? (
                  <Building2 className="h-3 w-3 text-[var(--text-muted)]" aria-hidden="true" />
                ) : (
                  <UserIcon className="h-3 w-3 text-[var(--text-muted)]" aria-hidden="true" />
                )}
                {user.type}
              </span>
            </div>

            <p className="mt-0.5 font-mono-data text-xs text-[var(--text-muted)] sm:text-sm">
              @{user.login}
            </p>
          </div>

          <div className="col-span-2 min-w-0">
          {user.bio ? (
            <p className="max-w-2xl break-words [overflow-wrap:anywhere] text-sm leading-relaxed text-[var(--text-secondary)] sm:mt-2.5">
              {user.bio}
            </p>
          ) : null}

          {/* Meta Chips */}
          <div className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[var(--text-secondary)]">
            {user.company ? (
              <span className="inline-flex items-center gap-1.5">
                <Building2 className="h-3.5 w-3.5 text-[var(--text-muted)]" aria-hidden="true" />
                {user.company}
              </span>
            ) : null}
            {user.location ? (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-[var(--text-muted)]" aria-hidden="true" />
                {user.location}
              </span>
            ) : null}
            {safeBlogUrl ? (
              <a
                href={safeBlogUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[var(--accent)] hover:underline"
              >
                <Globe className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate max-w-[200px]">
                  {displayHostname(safeBlogUrl)}
                </span>
              </a>
            ) : null}
            {safeTwitterUrl && twitterHandle ? (
              <a
                href={safeTwitterUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[var(--accent)] hover:underline"
              >
                <span className="font-semibold" aria-hidden="true">
                  𝕏
                </span>
                @{twitterHandle}
              </a>
            ) : null}
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-[var(--text-muted)]" aria-hidden="true" />
              Joined {formatJoinedDate(user.created_at)}
            </span>
          </div>

          {/* Key Counts */}
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[var(--border-subtle)] pt-3.5 text-xs">
            <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
              <Users className="h-3.5 w-3.5 text-[var(--text-muted)]" aria-hidden="true" />
              <strong className="font-mono-data font-semibold text-[var(--text-primary)] tabular-nums">
                {formatCompactNumber(user.followers)}
              </strong>{' '}
              followers
            </span>
            {!isOrg ? (
              <span className="text-[var(--text-secondary)]">
                <strong className="font-mono-data font-semibold text-[var(--text-primary)] tabular-nums">
                  {formatCompactNumber(user.following)}
                </strong>{' '}
                following
              </span>
            ) : null}
            <span className="text-[var(--text-secondary)]">
              <strong className="font-mono-data font-semibold text-[var(--text-primary)] tabular-nums">
                {formatCompactNumber(user.public_repos)}
              </strong>{' '}
              public repos
            </span>
            <span className="text-[var(--text-secondary)]">
              <strong className="font-mono-data font-semibold text-[var(--text-primary)] tabular-nums">
                {formatCompactNumber(user.public_gists)}
              </strong>{' '}
              public gists
            </span>
          </div>
          </div>
        </div>

        {/* External GitHub CTA */}
        {safeGitHubUrl ? (
          <div className="col-span-2 shrink-0 sm:col-span-1 sm:self-start">
            <a
              href={safeGitHubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-full items-center justify-center gap-2 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] transition hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)] hover:no-underline sm:w-auto"
            >
              View on GitHub
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        ) : null}
      </div>
    </section>
  );
}
