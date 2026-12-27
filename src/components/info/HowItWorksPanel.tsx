import { useState } from 'react';
import {
  Check,
  Copy,
  Cpu,
  Database,
  Globe,
  Info,
  Laptop,
  Layers,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';

type TabId = 'overview' | 'scoring' | 'local' | 'tech';

const TABS: { id: TabId; label: string }[] = [
  { id: 'overview', label: 'Methodology' },
  { id: 'scoring', label: 'Scoring Rubric' },
  { id: 'local', label: 'Local / Offline Use' },
  { id: 'tech', label: 'Stack & Privacy' },
];

const REPO_SCORE_ROWS = [
  { name: 'Recent Activity', max: 20, detail: '20 pts ≤30d · 16 ≤90d · 12 ≤180d · 8 ≤365d · 4 ≤2y' },
  { name: 'Description', max: 15, detail: '15 pts for 10+ chars · 8 pts for 1–9 chars' },
  { name: 'License', max: 15, detail: '15 pts SPDX license · 10 pts custom license' },
  { name: 'Community Reach', max: 15, detail: 'Log-scaled from stars & forks' },
  { name: 'Topics', max: 10, detail: '3 pts per topic, capped at 10 (4+ topics = max)' },
  { name: 'Homepage / Docs', max: 10, detail: '10 homepage URL · 8 GitHub Pages · 5 wiki' },
  { name: 'Issues Hygiene', max: 10, detail: 'Healthy open-issue ratio relative to stars/forks' },
  { name: 'Active Status', max: 5, detail: '5 pts when neither archived nor disabled' },
];

const PROFILE_PILLAR_ROWS = [
  { name: 'Profile Completeness', max: 20, detail: 'Name, bio, avatar, location, blog & contact links' },
  { name: 'Original vs Forked', max: 20, detail: 'Share of repos that are original rather than forks' },
  { name: 'Recent Activity', max: 20, detail: 'Active repos (90d) + 30-day public events' },
  { name: 'Docs & Repo Health', max: 20, detail: 'Average health score across top 20 original repos' },
  { name: 'Community Reach', max: 20, detail: 'Log-scaled stars, followers & forks' },
];

const RUN_LOCAL_COMMANDS = `git clone https://github.com/Ayankhan132/github-profile-analytics.git
cd github-profile-analytics
npm install
npm run dev`;

export function HowItWorksPanel() {
  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [copied, setCopied] = useState(false);

  const handleCopyCommands = async () => {
    try {
      await navigator.clipboard.writeText(RUN_LOCAL_COMMANDS);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-heading"
      className="dp-surface p-5 sm:p-6 no-print dp-fade-in"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Appendix
          </p>
          <h2
            id="how-it-works-heading"
            className="mt-0.5 text-base font-semibold tracking-tight text-[var(--text-primary)]"
          >
            How This Report Works
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            Runs 100% locally in your own browser on laptop or mobile — zero backend server, zero tracking, zero load on the author.
          </p>
        </div>

        <span className="inline-flex w-fit items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 font-mono-data text-[10px] font-semibold uppercase tracking-wider text-[var(--status-live-text)]">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Client-Side Only
        </span>
      </div>

      {/* Underline Report Tabs */}
      <div
        role="tablist"
        aria-label="How DevPulse works sections"
        className="no-scrollbar mt-4 flex flex-nowrap gap-5 overflow-x-auto border-b border-[var(--border-subtle)] sm:flex-wrap"
      >
        {TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={`-mb-px shrink-0 cursor-pointer border-b-2 pb-2.5 text-xs font-medium transition ${
                isActive
                  ? 'border-[var(--text-primary)] text-[var(--text-primary)]'
                  : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="mt-4">
        {activeTab === 'overview' ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="dp-surface-elevated p-4">
              <div className="flex items-center gap-2 text-[var(--text-muted)]">
                <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="font-mono-data text-[10px] font-semibold uppercase tracking-wider">
                  Step 01
                </span>
              </div>
              <h3 className="mt-2 text-sm font-semibold text-[var(--text-primary)]">
                Direct Browser Request
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                When you enter a GitHub username, your own phone or laptop calls GitHub&apos;s public API directly. Nothing passes through any custom server.
              </p>
            </div>

            <div className="dp-surface-elevated p-4">
              <div className="flex items-center gap-2 text-[var(--text-muted)]">
                <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="font-mono-data text-[10px] font-semibold uppercase tracking-wider">
                  Step 02
                </span>
              </div>
              <h3 className="mt-2 text-sm font-semibold text-[var(--text-primary)]">
                Audited On Your Device
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                All charts, language breakdowns, velocity stats, and 0–100 health scores are calculated locally in JavaScript right on your device.
              </p>
            </div>

            <div className="dp-surface-elevated p-4">
              <div className="flex items-center gap-2 text-[var(--text-muted)]">
                <Database className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="font-mono-data text-[10px] font-semibold uppercase tracking-wider">
                  Step 03
                </span>
              </div>
              <h3 className="mt-2 text-sm font-semibold text-[var(--text-primary)]">
                Local Cache &amp; Fallback
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                Profiles are cached in your browser&apos;s <code className="font-mono-data">localStorage</code> for 15 minutes (24h stale fallback) and switch to demo mode if offline or rate-limited.
              </p>
            </div>
          </div>
        ) : null}

        {activeTab === 'scoring' ? (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="dp-surface-elevated p-4">
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                Repository Health Score (100 pts)
              </h3>
              <ul className="mt-2.5 space-y-2 text-xs">
                {REPO_SCORE_ROWS.map((row) => (
                  <li
                    key={row.name}
                    className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)]/60 pb-2 last:border-b-0 last:pb-0"
                  >
                    <div>
                      <span className="font-medium text-[var(--text-primary)]">
                        {row.name}
                      </span>
                      <p className="text-[11px] text-[var(--text-muted)]">{row.detail}</p>
                    </div>
                    <span className="shrink-0 font-mono-data font-semibold text-[var(--accent)] tabular-nums">
                      {row.max} pts
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-col gap-3">
              <div className="dp-surface-elevated p-4">
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  Profile Health Summary (5 Pillars, 100 pts)
                </h3>
                <ul className="mt-2.5 space-y-2 text-xs">
                  {PROFILE_PILLAR_ROWS.map((row) => (
                    <li
                      key={row.name}
                      className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)]/60 pb-2 last:border-b-0 last:pb-0"
                    >
                      <div>
                        <span className="font-medium text-[var(--text-primary)]">
                          {row.name}
                        </span>
                        <p className="text-[11px] text-[var(--text-muted)]">{row.detail}</p>
                      </div>
                      <span className="shrink-0 font-mono-data font-semibold text-[var(--status-live-text)] tabular-nums">
                        {row.max} pts
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="dp-surface-elevated flex flex-wrap items-center gap-2 p-3 text-[11px] text-[var(--text-secondary)]">
                <span className="font-semibold text-[var(--text-primary)]">Grades:</span>
                <span><strong>A+</strong> 90–100</span>
                <span>·</span>
                <span><strong>A</strong> 80–89</span>
                <span>·</span>
                <span><strong>B</strong> 70–79</span>
                <span>·</span>
                <span><strong>C</strong> 60–69</span>
                <span>·</span>
                <span><strong>D</strong> 45–59</span>
                <span>·</span>
                <span><strong>F</strong> 0–44</span>
              </div>
            </div>
          </div>
        ) : null}

        {activeTab === 'local' ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="dp-surface-elevated p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                  <Laptop className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                  Run Locally on Your Laptop
                </h3>
                <button
                  type="button"
                  onClick={() => void handleCopyCommands()}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)] transition hover:bg-[var(--bg-hover)]"
                >
                  {copied ? (
                    <>
                      <Check className="h-3 w-3 text-[var(--status-live)]" aria-hidden="true" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" aria-hidden="true" />
                      Copy
                    </>
                  )}
                </button>
              </div>
              <pre className="mt-3 overflow-x-auto rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3 font-mono-data text-xs leading-relaxed text-[var(--text-primary)]">
                <code>{RUN_LOCAL_COMMANDS}</code>
              </pre>
              <p className="mt-2 text-[11px] text-[var(--text-muted)]">
                Requires Node.js 18+. Open the local URL shown in your terminal to explore everything offline or live.
              </p>
            </div>

            <div className="dp-surface-elevated flex flex-col justify-between p-4">
              <div>
                <h3 className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                  <Smartphone className="h-4 w-4 text-[var(--status-live)]" aria-hidden="true" />
                  Use on Mobile (Zero Load on Author)
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                  When hosted as a static site (like GitHub Pages), your phone downloads the static app files once and runs everything inside your mobile browser. No backend server is ever contacted—so even if 10,000 people open it at once, it adds zero load to the creator&apos;s machine.
                </p>
              </div>
              <div className="mt-3 flex items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-[11px] text-[var(--text-secondary)]">
                <Info className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
                <span>Tip: Use <strong>Share → Add to Home Screen</strong> on your phone to use it like a native app.</span>
              </div>
            </div>
          </div>
        ) : null}

        {activeTab === 'tech' ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="dp-surface-elevated p-4">
              <h3 className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                <Layers className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                Tech Stack
              </h3>
              <ul className="mt-2.5 space-y-1.5 text-xs text-[var(--text-secondary)]">
                <li><strong className="text-[var(--text-primary)]">UI:</strong> React 19 + TypeScript (strict) + Tailwind CSS v4</li>
                <li><strong className="text-[var(--text-primary)]">Charts:</strong> Recharts 3 + <code className="font-mono-data">lucide-react</code> icons</li>
                <li><strong className="text-[var(--text-primary)]">Build:</strong> Vite 8 (100% static bundle)</li>
                <li><strong className="text-[var(--text-primary)]">Tests:</strong> Vitest 5 + Testing Library (46 tests)</li>
              </ul>
            </div>

            <div className="dp-surface-elevated p-4">
              <h3 className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                <ShieldCheck className="h-4 w-4 text-[var(--status-live)]" aria-hidden="true" />
                Privacy &amp; Safety Guarantees
              </h3>
              <ul className="mt-2.5 space-y-1.5 text-xs text-[var(--text-secondary)]">
                <li>No login, no API keys, no cookies, no analytics trackers.</li>
                <li>All cached data stays in your own browser (max 15 profiles).</li>
                <li>External links are sanitized to allow only <code className="font-mono-data">http://</code> and <code className="font-mono-data">https://</code>.</li>
                <li>Reserved non-profile GitHub URLs (like <code className="font-mono-data">/topics/</code>) are caught before fetching.</li>
              </ul>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
