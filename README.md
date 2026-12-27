# DevPulse

**GitHub Profile & Repo Analytics Dashboard** — Turn any public GitHub username or profile URL into an interactive visual report with language breakdowns, repository health scores, star/fork velocity, activity trends, and a shareable summary card.

![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=0D1117)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-5-6E9F18?logo=vitest&logoColor=white)

---

## Why DevPulse?

Recruiters, teammates, and open-source maintainers often spend minutes clicking through dozens of repositories just to understand what a developer builds and how well their projects are maintained. **DevPulse** connects directly to the live GitHub REST API v3 from the browser—zero backend, zero OAuth, zero API keys—and transforms any public profile into clear, actionable analytics in seconds. When offline or rate-limited, it seamlessly falls back to cached snapshots or curated built-in demo profiles so the dashboard is always ready to explore.

## 100% Client-Side (Zero Server Load)

Every visitor runs DevPulse **directly inside their own laptop or mobile browser**:

- **No backend server & zero load on the author** — All API calls, charts, caching, and 0–100 health score calculations happen locally on the visitor's own device.
- **No login, no API keys, no tracking** — Cached snapshots stay strictly inside each visitor's own browser `localStorage` (max 15 entries).
- **Run on a laptop locally:**
  ```bash
  git clone https://github.com/Ayankhan132/github-profile-analytics.git
  cd github-profile-analytics
  npm install
  npm run dev
  ```
- **Use on mobile:** Deploy via the included **GitHub Pages** workflow (`.github/workflows/deploy.yml`). Visitors download the static HTML/JS/CSS once and run everything locally in their phone browser (they can even tap **Share → Add to Home Screen**).

---

## Features

- **Live GitHub REST API v3 Integration** — Enter any GitHub username or paste a full `https://github.com/<user>` profile URL. Inputs are normalized and validated before fetching, and external links are sanitized to allow only `http://` and `https://`.
- **3 Built-In Demo Profiles + Graceful Fallback** — Explore instantly with zero network calls using curated User and Organization profiles (`maya-lin-dev`, `alex-rivera-os`, `nordic-ui-labs`). On HTTP `403`/`429` rate limits, timeouts, or network errors, DevPulse automatically falls back to stale cache or demo data with a clear status banner.
- **Profile Overview & KPI Strip** — Displays avatar, User/Organization badge, bio, metadata links, follower/repo/gist counts, and 5 tabular-numeral KPIs (Total Stars, Total Forks, Original Repos, Avg Health Score, Top Language).
- **Interactive Data Visualizations** (Recharts 3):
  - **Top Languages** — Toggle Donut / Bar view, Repo Count vs. Size-Weighted (approx.), and Original Only vs. Including Forks, with clickable legend cross-filtering into the Repository Explorer.
  - **Top Repositories** — Horizontal bar chart switching between Stars, Forks, and Velocity (stars/month & forks/month with clamped `ageMonths >= 1`).
  - **Activity & Events** — 12-month `pushed_at` timeline combined with a 30-day public events breakdown (plus an explanatory notice when GitHub returns an empty events feed).
- **Deterministic Repo & Profile Health Scoring** — Transparent 0–100 scores and `A+`–`F` grades for every repository and an overarching 5-pillar profile assessment with prioritized improvement tips.
- **Filterable Repository Explorer** — Search, language dropdown, kind pills (`All`, `Original`, `Forks`, `Active`, `Archived`), multi-field sorting, `Table` / `Grid` view toggle, and `Clear filters`.
- **Shareable Profile Summary Card** — Visual snapshot card with **Copy Markdown**, **Copy JSON**, **Download SVG**, **Print / Save PDF** (isolated print stylesheet), and **Copy Share URL**.
- **URL Deep Linking & TTL Caching** — Reads and syncs `?user=<handle>` in the URL bar. Caches live profiles in memory + `localStorage` (15-min fresh TTL, 24-hr stale-while-error TTL, LRU cap of 15 entries).
- **Responsive Dark & Light UI** — Semantic CSS custom properties across `375px` mobile, `768px` tablet, and `1440px` desktop with zero-FOUC theme initialization, keyboard-accessible landmarks, `aria-live` status updates, and `prefers-reduced-motion` support.

---

## How Health Scoring Works

All scoring functions live in `src/lib/healthScore.ts` as **100% pure, deterministic functions** (with injectable `nowMs` for reproducible tests).

### Grade Bands

| Grade | Score Range |
| :--- | :---: |
| **A+** | 90 – 100 |
| **A** | 80 – 89 |
| **B** | 70 – 79 |
| **C** | 60 – 69 |
| **D** | 45 – 59 |
| **F** | 0 – 44 |

### Repository Health Score (8 Criteria, 100 Points Max)

| Criterion | Max Points | Scoring Logic |
| :--- | :---: | :--- |
| **Description** | 15 | `15` for 10+ chars · `8` for 1–9 chars · `0` if missing |
| **Topics** | 10 | `3` pts per topic, capped at `10` (4+ topics = full points) |
| **License** | 15 | `15` for valid SPDX license · `10` for custom/other · `0` if none |
| **Homepage / Docs** | 10 | `10` for homepage URL · `8` for GitHub Pages · `5` for wiki · `0` if none |
| **Recent Activity** | 20 | `20` ≤30d · `16` ≤90d · `12` ≤180d · `8` ≤365d · `4` ≤730d · `0` >2y or none |
| **Community Engagement** | 15 | Log-scaled: `min(15, round(log10(1 + stars + forks * 2) * 5))` |
| **Issues Hygiene** | 10 | `10` healthy open ratio · `8` zero open issues · `7`/`4`/`2` higher backlogs · `5` if disabled |
| **Active Status** | 5 | `5` if neither archived nor disabled · `0` otherwise |

### Profile Health Summary (5 Pillars, 100 Points Max)

| Pillar | Max Points | What It Measures |
| :--- | :---: | :--- |
| **Profile Completeness** | 20 | User/Organization-aware check of display name, bio, avatar, location, blog, and contact links |
| **Original vs Forked** | 20 | Share of public repositories that are original rather than forks |
| **Recent Activity** | 20 | Ratio of original repos pushed within 90 days (12 pts) + log-scaled 30-day public events (8 pts) |
| **Docs & Repo Health** | 20 | Average Repo Health Score across up to 20 top original repositories by stars |
| **Community Reach** | 20 | Log-scaled reach across stars (10 pts), followers (6 pts), and forks (4 pts) |

---

## Architecture & Tech Stack

- **Core:** React 19, TypeScript 5.9 (`strict`), Vite 8
- **Styling:** Tailwind CSS v4 (`@tailwindcss/vite`), semantic CSS custom properties (`tokens.css`), print stylesheet (`print.css`)
- **Charts & Icons:** Recharts 3, `lucide-react`
- **Testing & Quality:** Vitest 5, Testing Library (`jsdom`), ESLint 9 (flat config)

### Strict Dependency DAG

No circular imports:

```text
src/types/github.ts
   ▲
   ├── src/data/demoProfiles.ts
   ├── src/services/cache.ts ◄── src/services/github.ts
   ├── src/lib/{format,url,healthScore,analytics}.ts
   ▲
   ├── src/hooks/{useTheme,useProfileData,useRepoFilter}.ts
   ▲
   └── src/components/**
       ▲
       └── src/App.tsx
```

### Project Structure

```text
devpulse/
├── index.html                        # Entry HTML, OG tags, zero-FOUC theme script
├── public/favicon.svg                # DevPulse brand SVG icon
├── src/
│   ├── main.tsx                      # React root mount
│   ├── App.tsx                       # App shell, landmarks, cross-filtering
│   ├── styles/                       # tokens.css, global.css, print.css
│   ├── types/github.ts               # Shared DTO, API, Health, Analytics & UI types
│   ├── data/demoProfiles.ts          # 3 curated offline demo profiles (2 Users + 1 Org)
│   ├── services/
│   │   ├── cache.ts                  # TTL + LRU cache (memory + safe localStorage)
│   │   └── github.ts                 # REST v3 client, timeout, rate-limit parser, pagination
│   ├── lib/
│   │   ├── analytics.ts              # Languages, KPIs, velocity, 12m timeline, events
│   │   ├── healthScore.ts            # Deterministic Repo & Profile health scorers
│   │   ├── format.ts                 # Compact numbers, relative time, MD/JSON/SVG builders
│   │   └── url.ts                    # Username validation, URL sanitization, ?user= sync
│   ├── hooks/
│   │   ├── useTheme.ts               # Dark/light preference persisted to localStorage
│   │   ├── useProfileData.ts         # Fetch, cache, AbortController & demo fallback state
│   │   └── useRepoFilter.ts          # Search, filter, sort & responsive view mode
│   └── components/
│       ├── layout/                   # Header, StatusBanner, Footer
│       ├── profile/                  # ProfileOverviewCard, KpiGrid
│       ├── charts/                   # LanguageChart, TopReposChart, ActivityChart
│       ├── health/                   # HealthSummaryPanel, HealthBadge
│       ├── repos/                    # RepoExplorer, RepoTable, RepoCardGrid
│       ├── share/                    # ShareSummaryCard
│       └── feedback/                 # DashboardSkeleton, ErrorState, EmptyState
└── tests/
    ├── setup.ts
    ├── unit/                         # Pure logic & service tests (6 files)
    └── integration/App.test.tsx      # End-to-end UI flow tests (RTL)
```

---

## Getting Started

```bash
# 1. Install dependencies
npm install

# 2. Start local dev server
npm run dev

# 3. Type-check and lint
npm run typecheck
npm run lint

# 4. Run unit & integration tests
npm run test:run

# 5. Build and preview production bundle
npm run build
npm run preview
```

---

## GitHub API Rate Limits & Offline Demo Mode

- **Unauthenticated Limit:** GitHub's REST API allows **60 requests/hour per IP** without authentication (GraphQL is unavailable unauthenticated, so DevPulse uses REST v3).
- **Caching Strategy:**
  - **Fresh TTL (`15 min`):** Subsequent lookups for the same user serve immediately from cache without spending API quota.
  - **Stale-while-Error TTL (`24 hr`):** If a live request fails due to rate limits (`403`/`429`) or network issues, DevPulse serves the last cached snapshot with a warning badge.
  - **LRU Cap (`15 entries`):** Keeps `localStorage` usage bounded and handles private-browsing/quota errors gracefully.
- **Pagination Cap:** Fetches up to **3 pages (300 repositories)** per profile, and only requests additional pages when remaining rate-limit quota is `>= 10`.
- **Instant Demo Mode:** Initial loads without `?user=` open `maya-lin-dev` offline with zero API calls. Switch anytime between `maya-lin-dev` (User), `alex-rivera-os` (User), and `nordic-ui-labs` (Organization).

---

## How to Explain This Project

> *"I built a dashboard that connects to the GitHub API and turns any developer's profile into visual analytics so you can quickly understand their coding activity and strengths."*

**Skills Demonstrated:** Real REST API integration with timeout/abort/rate-limit handling · client-side TTL/LRU caching · pure data transformation & deterministic scoring · interactive charts & cross-filtering · responsive dark/light accessible UI · clean layered frontend architecture · unit & integration testing.
