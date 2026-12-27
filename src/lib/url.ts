const GITHUB_USERNAME_REGEX = /^[a-zA-Z0-9](?:[a-zA-Z0-9]|-(?=[a-zA-Z0-9])){0,38}$/;

/**
 * Top-level GitHub routes that are site sections rather than user/org profiles.
 * Checked when a user pastes a `github.com/<segment>` URL.
 */
const RESERVED_GITHUB_PATHS = new Set([
  'about',
  'advisories',
  'apps',
  'blog',
  'codespaces',
  'collections',
  'contact',
  'customer-stories',
  'developers',
  'docs',
  'education',
  'enterprise',
  'events',
  'explore',
  'features',
  'gist',
  'gists',
  'issues',
  'join',
  'login',
  'marketplace',
  'new',
  'notifications',
  'orgs',
  'pricing',
  'privacy',
  'pulls',
  'readme',
  'resources',
  'search',
  'security',
  'settings',
  'site',
  'skills',
  'solutions',
  'sponsors',
  'stars',
  'status',
  'team',
  'terms',
  'topics',
  'trending',
  'watching',
]);

export interface UsernameValidationResult {
  valid: boolean;
  username: string;
  error?: string;
}

/**
 * Strips whitespace, leading `@`, and pasted `github.com/<user>` URLs,
 * then validates against GitHub's official username rules (1–39 chars).
 */
export function normalizeAndValidateUsername(raw: string): UsernameValidationResult {
  let candidate = raw.trim();

  if (!candidate) {
    return {
      valid: false,
      username: '',
      error: 'Enter a GitHub username or profile URL.',
    };
  }

  // Handle pasted GitHub URLs like https://github.com/octocat/ or github.com/octocat?tab=repositories
  const urlMatch = candidate.match(
    /^(?:https?:\/\/)?(?:www\.)?github\.com\/([^/?#\s]+)(?:[/?#].*)?$/i,
  );
  if (urlMatch?.[1]) {
    const segment = urlMatch[1];
    if (RESERVED_GITHUB_PATHS.has(segment.toLowerCase())) {
      return {
        valid: false,
        username: '',
        error: `That's a GitHub "${segment}" page, not a user or org profile. Try a username like "octocat" or "https://github.com/octocat".`,
      };
    }
    candidate = segment;
  }

  // Strip leading @ handle prefix
  if (candidate.startsWith('@')) {
    candidate = candidate.slice(1).trim();
  }

  // Remove trailing slash if pasted without scheme
  candidate = candidate.replace(/\/+$/, '');

  if (!candidate) {
    return {
      valid: false,
      username: '',
      error: 'Enter a GitHub username or profile URL.',
    };
  }

  if (candidate.length > 39) {
    return {
      valid: false,
      username: candidate,
      error: 'GitHub usernames must be 39 characters or fewer.',
    };
  }

  if (!GITHUB_USERNAME_REGEX.test(candidate)) {
    return {
      valid: false,
      username: candidate,
      error:
        'Use only letters, numbers, or single hyphens (cannot start, end, or repeat hyphens).',
    };
  }

  return { valid: true, username: candidate };
}

/**
 * Normalizes and validates an external URL (e.g. profile `blog` or repo `homepage`).
 * Prepends `https://` when scheme is omitted, and strictly allows only `http:` and `https:`.
 */
export function sanitizeExternalUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Block dangerous or non-web schemes explicitly
  const schemeMatch = trimmed.match(/^([a-zA-Z][a-zA-Z0-9+.-]*):/);
  if (schemeMatch?.[1]) {
    const scheme = schemeMatch[1].toLowerCase();
    if (scheme !== 'http' && scheme !== 'https') {
      return null;
    }
  }

  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;

  try {
    const parsed = new URL(withScheme);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    if (!parsed.hostname || !parsed.hostname.includes('.')) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

/**
 * Reads the `?user=` query parameter from `window.location.search`.
 */
export function getUserQueryParam(search?: string): string | null {
  const queryString =
    search !== undefined
      ? search
      : typeof window !== 'undefined'
        ? window.location.search
        : '';
  const params = new URLSearchParams(queryString);
  const value = params.get('user');
  return value && value.trim().length > 0 ? value.trim() : null;
}

/**
 * Syncs `?user=<username>` into the browser URL using `history.replaceState` without reloading.
 */
export function setUserQueryParam(username: string | null): void {
  if (typeof window === 'undefined' || !window.history?.replaceState) {
    return;
  }
  const url = new URL(window.location.href);
  if (username && username.trim().length > 0) {
    url.searchParams.set('user', username.trim());
  } else {
    url.searchParams.delete('user');
  }
  window.history.replaceState(null, '', url.toString());
}
