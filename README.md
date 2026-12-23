# flyers-fan

`flyers-fan` is a Philadelphia Flyers dashboard built with React, Vite, and Tailwind CSS. It pulls live NHL data through a small Vercel edge proxy and presents it in a fan-focused interface. The active season rolls forward automatically (see `src/lib/season.js`).

## What the app includes

- A dashboard with the Flyers' record, recent form, live-game status, and Metro context
- A schedule view for the season game log and recent results
- A standings view focused on the Metropolitan Division and Eastern Conference
- A "Game Tape" page for the current live game or most recent finished game
- Adaptive polling that refreshes live games more often than season-long data
- An Analytics page (`/analytics`) with a team assessment built from MoneyPuck data: process vs. results, finishing and goaltending above expected, a player impact table, line and pair results, goalie GSAx, rolling 10-game trends, and rule-based flags that call out the biggest issues
- Keyboard shortcuts: `1` dashboard, `2` schedule, `3` standings, `4` game tape

## How it works

The frontend does not call the NHL API directly. Browser requests go to `/api/nhl`, which is implemented in [api/nhl.js](api/nhl.js). That edge function:

- Proxies requests to `https://api-web.nhle.com`
- Adds CORS headers so the browser can fetch NHL data
- Applies short cache windows based on the endpoint type
- Keeps live game data fresher than standings and season schedule data

The app is intentionally Flyers-specific right now. The main hard-coded values live in [src/App.jsx](src/App.jsx):

- `TEAM_ABBR = 'PHI'`

## Analytics data

`/api/analytics?team=PHI` (see [api/analytics.js](api/analytics.js)) downloads MoneyPuck's public season CSVs and the team's game-by-game file, then computes the assessment in [api/_lib/analytics.js](api/_lib/analytics.js). MoneyPuck updates after games finish, so the CDN caches each team's response for 3 hours and serves the cached copy while it rebuilds. No storage or API keys needed.

The flag rules and their thresholds live at the bottom of `api/_lib/analytics.js`. Test against downloaded CSVs with:

```bash
node api/_lib/analytics.test.mjs path/to/csv-folder
```

Data credit: [MoneyPuck.com](https://moneypuck.com/data.htm). Check their terms before adding ads or paid features.

`/api/analytics?player=<id>` compares one player with everyone at the same position who has 10+ games ([api/_lib/report.js](api/_lib/report.js)). It feeds the Report Card on player pages and the share image at `/api/og?panel=report&player=<id>`.

Tooltip wording lives in [src/data/statGlossary.js](src/data/statGlossary.js). Wrap any label in `<StatTip stat="key">` to explain it. Game Tape's "Why They Won/Lost" comes from [src/lib/verdict.js](src/lib/verdict.js) and uses our own live xG model, not MoneyPuck.

## Colors

flyers.fan wears the NHL Hometown Remix jersey (slate grey, burnt orange, cream); scumbag.hockey keeps neutral charcoal. Both palettes live in [src/index.css](src/index.css), the Flyers accent in [src/teamContext.jsx](src/teamContext.jsx), and the share cards in [api/og.js](api/og.js). For see-through team colors use `bg-team/10` or `text-team-accent/70`. `bg-[var(--team-primary)]/10` produces no CSS.

## Search engines and sharing

- [middleware.js](middleware.js) gives crawlers and link previews each page's own title, description, canonical link, share image and main text. People get the normal app.
- Page titles and descriptions live in [src/lib/pageMeta.js](src/lib/pageMeta.js). A new page needs an entry there and in the middleware `matcher`.
- `/sitemap.xml` ([api/sitemap.js](api/sitemap.js)) lists every page, finished Flyers game and roster player. `/feed.xml` ([api/verdict.js](api/verdict.js)) is an RSS feed of game verdicts.
- Canonical links use `www`, because the bare domains redirect there. Keep `/api/` crawlable in robots.txt.

## Tech stack

- React 19
- Vite 8
- Tailwind CSS 3
- Lucide React
- Vercel Edge Functions

## Local development

This project does not require API keys or environment variables.

1. Install dependencies:

```bash
npm install
```

2. Run the app with the Vercel API route available:

```bash
npx vercel dev
```

`npm run dev` starts the Vite frontend, but the app expects `/api/nhl` to exist. Since that route lives in [api/nhl.js](api/nhl.js), plain Vite dev mode is not enough unless you add your own local proxy setup.

## Build

To produce the frontend bundle:

```bash
npm run build
```

To preview the full app with the NHL proxy, use Vercel locally or deploy it to Vercel.

## Data sources

The current UI is built from these NHL endpoints:

- `v1/club-schedule-season/PHI/20252026`
- `v1/standings/now`
- `v1/gamecenter/:id/boxscore`
- `v1/gamecenter/:id/right-rail`
- `v1/gamecenter/:id/landing`

## Project structure

```text
.
|-- api/
|   `-- nhl.js
|-- public/
|   |-- favicon.svg
|   `-- icons.svg
|-- src/
|   |-- App.jsx
|   |-- index.css
|   |-- main.jsx
|   `-- assets/
|       `-- hero.png
|-- index.html
`-- package.json
```

## Deployment

Deploy the repo to Vercel so the static frontend and `/api/nhl` edge function are served together.
