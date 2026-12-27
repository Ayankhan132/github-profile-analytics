import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../../src/App';
import { clearProfileCache } from '../../src/services/cache';
import type {
  GitHubEventDto,
  GitHubRepoDto,
  GitHubUserDto,
} from '../../src/types/github';

const MOCK_USER: GitHubUserDto = {
  login: 'octodev',
  id: 4242,
  avatar_url: 'https://avatars.githubusercontent.com/u/4242?v=4',
  html_url: 'https://github.com/octodev',
  type: 'User',
  name: 'Octo Dev',
  company: 'Open Source Co',
  blog: 'https://octodev.example.com',
  location: 'San Francisco, CA',
  bio: 'Building clean TypeScript tools and visual developer analytics.',
  twitter_username: 'octodev',
  public_repos: 2,
  public_gists: 3,
  followers: 1200,
  following: 45,
  created_at: '2021-03-10T00:00:00Z',
  updated_at: '2026-12-20T00:00:00Z',
};

const MOCK_REPOS: GitHubRepoDto[] = [
  {
    id: 1,
    name: 'alpha-cli',
    full_name: 'octodev/alpha-cli',
    html_url: 'https://github.com/octodev/alpha-cli',
    description: 'Zero-config CLI toolkit for automated releases.',
    fork: false,
    archived: false,
    language: 'TypeScript',
    stargazers_count: 540,
    forks_count: 64,
    watchers_count: 540,
    open_issues_count: 3,
    topics: ['cli', 'typescript', 'release'],
    license: { key: 'mit', name: 'MIT License', spdx_id: 'MIT' },
    homepage: 'https://alpha-cli.example.com',
    default_branch: 'main',
    size: 1200,
    created_at: '2025-01-10T00:00:00Z',
    updated_at: '2026-12-20T00:00:00Z',
    pushed_at: '2026-12-20T00:00:00Z',
  },
  {
    id: 2,
    name: 'beta-fork',
    full_name: 'octodev/beta-fork',
    html_url: 'https://github.com/octodev/beta-fork',
    description: 'Forked utility for testing edge cases.',
    fork: true,
    archived: false,
    language: 'Python',
    stargazers_count: 4,
    forks_count: 1,
    watchers_count: 4,
    open_issues_count: 0,
    topics: ['python'],
    license: null,
    homepage: null,
    default_branch: 'main',
    size: 320,
    created_at: '2025-06-01T00:00:00Z',
    updated_at: '2026-11-15T00:00:00Z',
    pushed_at: '2026-11-15T00:00:00Z',
  },
];

const MOCK_EVENTS: GitHubEventDto[] = [];

function makeJsonResponse(
  body: unknown,
  status = 200,
  headers: Record<string, string> = {},
): Response {
  const futureReset = Math.floor(Date.now() / 1000) + 1800;
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'x-ratelimit-limit': '60',
      'x-ratelimit-remaining': '57',
      'x-ratelimit-used': '3',
      'x-ratelimit-reset': String(futureReset),
      ...headers,
    },
  });
}

describe('DevPulse App integration', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    clearProfileCache();
    window.localStorage.clear();
    document.documentElement.setAttribute('data-theme', 'dark');
    window.history.replaceState(null, '', '/');
    globalThis.fetch = vi.fn();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('loads the default demo profile instantly with zero network calls', () => {
    render(<App />);

    expect(globalThis.fetch).not.toHaveBeenCalled();
    expect(screen.getByRole('heading', { name: 'Maya Lin' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(/Demo Mode/i);
    const kpiRegion = screen.getByRole('region', { name: /Key profile metrics/i });
    expect(within(kpiRegion).getByText('Total Stars')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Language Breakdown/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Top Repositories/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Activity & Push Timeline/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Profile Health Summary/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Repository Explorer/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Shareable Profile Summary Card/i })).toBeInTheDocument();
  });

  it('switches between curated demo profiles via header chips', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /alex-rivera-os/i }));
    expect(screen.getByRole('heading', { name: 'Alex Rivera' })).toBeInTheDocument();
    expect(window.location.search).toContain('user=alex-rivera-os');

    await user.click(screen.getByRole('button', { name: /nordic-ui-labs/i }));
    expect(screen.getByRole('heading', { name: 'Nordic UI Labs' })).toBeInTheDocument();
    expect(screen.getByText('Organization')).toBeInTheDocument();
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });

  it('blocks invalid username submissions and displays inline validation error', async () => {
    const user = userEvent.setup();
    render(<App />);

    const input = screen.getByRole('textbox', {
      name: /GitHub username or profile URL/i,
    });
    await user.type(input, '-bad--user-');
    await user.click(screen.getByRole('button', { name: /^Analyze$/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(
      /cannot start, end, or repeat hyphens/i,
    );
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });

  it('fetches a live mocked profile, displays skeleton, and renders live status badge', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.mocked(globalThis.fetch);

    let resolveUser: ((res: Response) => void) | undefined;
    const pendingUserPromise = new Promise<Response>((resolve) => {
      resolveUser = resolve;
    });

    fetchMock.mockImplementation((input) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.endsWith('/users/octodev')) {
        return pendingUserPromise;
      }
      if (url.includes('/users/octodev/repos')) {
        return Promise.resolve(makeJsonResponse(MOCK_REPOS));
      }
      if (url.includes('/users/octodev/events/public')) {
        return Promise.resolve(makeJsonResponse(MOCK_EVENTS));
      }
      return Promise.reject(new Error(`Unexpected URL: ${url}`));
    });

    render(<App />);

    const input = screen.getByRole('textbox', {
      name: /GitHub username or profile URL/i,
    });
    await user.type(input, 'octodev');
    await user.click(screen.getByRole('button', { name: /^Analyze$/i }));

    expect(
      await screen.findByLabelText(/Loading GitHub profile analytics/i),
    ).toBeInTheDocument();

    resolveUser?.(makeJsonResponse(MOCK_USER));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Octo Dev' })).toBeInTheDocument();
    });

    const status = screen.getByRole('status');
    expect(status).toHaveTextContent(/Live GitHub API/i);
    expect(status).toHaveTextContent(/57\/60 left/i);

    // Empty events window message should be visible when events is []
    expect(
      screen.getByText(/rolling 30-day events window/i),
    ).toBeInTheDocument();
  });

  it('renders 404 Not Found recovery UI with working demo profile buttons', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.mocked(globalThis.fetch);

    fetchMock.mockImplementation(() =>
      Promise.resolve(makeJsonResponse({ message: 'Not Found' }, 404)),
    );

    render(<App />);

    const input = screen.getByRole('textbox', {
      name: /GitHub username or profile URL/i,
    });
    await user.type(input, 'nobody-here-xyz');
    await user.click(screen.getByRole('button', { name: /^Analyze$/i }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(/@nobody-here-xyz/i);
    expect(alert).toHaveTextContent(/not found/i);

    await user.click(within(alert).getByRole('button', { name: /@nordic-ui-labs/i }));
    expect(screen.getByRole('heading', { name: 'Nordic UI Labs' })).toBeInTheDocument();
  });

  it('gracefully falls back to demo mode on 403 rate limit error', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.mocked(globalThis.fetch);

    fetchMock.mockImplementation(() =>
      Promise.resolve(
        makeJsonResponse({ message: 'API rate limit exceeded' }, 403, {
          'x-ratelimit-remaining': '0',
        }),
      ),
    );

    render(<App />);

    const input = screen.getByRole('textbox', {
      name: /GitHub username or profile URL/i,
    });
    await user.type(input, 'some-live-user');
    await user.click(screen.getByRole('button', { name: /^Analyze$/i }));

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(/Demo Fallback/i);
    });
    expect(screen.getByRole('status')).toHaveTextContent(/rate limit/i);
    expect(screen.getByRole('button', { name: /Retry Live/i })).toBeInTheDocument();
  });

  it('supports Repository Explorer search, language filter, kind pills, sort, view mode, and Clear filters', async () => {
    const user = userEvent.setup();
    render(<App />);

    const explorer = screen.getByRole('region', { name: /Repository Explorer/i });
    const repoSearch = within(explorer).getByRole('textbox', {
      name: /Filter repositories/i,
    });

    // Search filter
    await user.type(repoSearch, 'pulse-query');
    expect(within(explorer).getByText(/Showing/i)).toHaveTextContent('Showing 1 of 18');

    // Clear filters
    await user.click(within(explorer).getByRole('button', { name: /Clear filters/i }));
    expect(within(explorer).getByText(/Showing/i)).toHaveTextContent('Showing 18 of 18');

    // Kind pill filter (Forks)
    const kindGroup = within(explorer).getByRole('group', {
      name: /Filter repositories by type/i,
    });
    await user.click(within(kindGroup).getByRole('button', { name: /^Forks$/i }));
    expect(within(explorer).getByText(/Showing/i)).toHaveTextContent('Showing 3 of 18');

    // Reset and filter by language
    await user.click(within(kindGroup).getByRole('button', { name: /^All$/i }));
    const langSelect = within(explorer).getByRole('combobox', {
      name: /Filter by programming language/i,
    });
    await user.selectOptions(langSelect, 'Python');
    expect(within(explorer).getByText(/Showing/i)).not.toHaveTextContent('Showing 18 of 18');

    // Sort change
    const sortSelect = within(explorer).getByRole('combobox', {
      name: /Sort repositories by/i,
    });
    await user.selectOptions(sortSelect, 'name');
    expect(sortSelect).toHaveValue('name');

    // View mode toggle (Grid <-> Table)
    await user.click(within(explorer).getByRole('button', { name: /^Grid$/i }));
    expect(within(explorer).queryByRole('table')).not.toBeInTheDocument();
    await user.click(within(explorer).getByRole('button', { name: /^Table$/i }));
    expect(within(explorer).getByRole('table')).toBeInTheDocument();
  });

  it('toggles theme on <html> and persists preference in localStorage', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    const toggleBtn = screen.getByRole('button', { name: /Switch to light theme/i });
    await user.click(toggleBtn);

    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    expect(window.localStorage.getItem('devpulse:theme')).toBe('light');
  });

  it('copies Markdown, JSON, and Share URL from Share Summary Card with feedback', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });

    render(<App />);

    const shareSection = screen.getByRole('region', {
      name: /Shareable Profile Summary Card/i,
    });

    await user.click(within(shareSection).getByRole('button', { name: /Copy Markdown/i }));
    await waitFor(() => {
      expect(writeText).toHaveBeenCalledTimes(1);
    });
    expect(writeText.mock.calls[0]?.[0]).toContain('### DevPulse Summary');
    expect(await within(shareSection).findByText('Copied Markdown!')).toBeInTheDocument();

    await user.click(within(shareSection).getByRole('button', { name: /Copy JSON/i }));
    await waitFor(() => {
      expect(writeText).toHaveBeenCalledTimes(2);
    });
    expect(writeText.mock.calls[1]?.[0]).toContain('"generatedBy": "DevPulse"');

    await user.click(within(shareSection).getByRole('button', { name: /Copy Share URL/i }));
    await waitFor(() => {
      expect(writeText).toHaveBeenCalledTimes(3);
    });
    expect(writeText.mock.calls[2]?.[0]).toContain('?user=maya-lin-dev');
  });
});
