# Trade Review Library

> The strongest differentiator is not more statistics. It is a clean, chronological explanation of **context → thesis → execution → management → outcome → lesson**, backed by real fills and market data.

This is the product's driving principle. Every feature should make that explanation clearer, more accurate, or easier to revisit. Features that add activity without improving the review should be left out.

The technical architecture, data model, delivery milestones, and acceptance criteria are documented in [IMPLEMENTATION_PLAN.md](./IMPLEMENTATION_PLAN.md).

## Local development

Prerequisites: Node.js 24 or newer and Docker with Compose.

    cp .env.example .env
    npm install
    npm run dev:all

`npm run dev:all` starts PostgreSQL and the local S3-compatible object store, creates the `trading-journal` bucket if it is missing, applies every committed migration, and starts the single Next.js application. The app is available at http://localhost:3000; the database-aware health check is at http://localhost:3000/api/health; and the object-storage console is at http://localhost:9001.

To run parts separately:

    docker compose up -d --wait
    npm run storage:init
    npm run db:migrate
    npm run dev

The object store is MinIO, run from the community-maintained `pgsty/minio` and
`pgsty/mc` images because MinIO no longer publishes `minio/minio` or `minio/mc`
on Docker Hub. Both tags are pinned in `docker-compose.yml`. The console (branded
Silo by the fork) signs in with the `S3_ACCESS_KEY_ID` and `S3_SECRET_ACCESS_KEY`
values from `.env.example`.

The complete local verification commands are:

    npm run check
    npm run build

`npm test` exercises the framework-independent backend directly. It does not start Next.js, render React, or launch a browser. `npm run check:boundaries` enforces the dependency direction described in [ADR 0002](./docs/decisions/0002-single-nextjs-application.md).

## Owner access

Reading the trade library is public. Creating, editing, uploading, and deleting
require a private owner session. Configure `ADMIN_ENTRY_KEY`, `ADMIN_PASSWORD`,
and `ADMIN_SESSION_SECRET` in `.env` and as Railway secrets. Generate the two
random values with:

```sh
openssl rand -hex 24      # ADMIN_ENTRY_KEY
openssl rand -base64 48   # ADMIN_SESSION_SECRET
```

Open `/admin/<ADMIN_ENTRY_KEY>` manually to sign in with `ADMIN_PASSWORD`. The
route is intentionally not linked from the public application, but the password
and signed HTTP-only session are the security boundary. Changing
`ADMIN_SESSION_SECRET` invalidates every existing session.

## Product concept

The platform is a quiet, searchable library of trading days. It brings together reviews created across trading platforms without trying to replace their charting and annotation tools.

The primary record is a **daily review**, because the trades taken on the same day share market structure, session context, and often the same thesis. A daily review contains:

- The date, instruments, account, and session context.
- A short daily thesis and final lesson.
- Usually two or three trade executions reconstructed from order fills.
- Notes and structured tags.
- Screenshots created in TradingView or another charting platform.
- A final summary connecting the day's context, decisions, outcomes, and lessons.

## Screenshot model

Each trade review should ideally contain two screenshots with distinct purposes.

### 1. Entry-context screenshot

Captured at, or reconstructed to represent, the moment the trade was taken. It shows only the information that was available to the trader at decision time.

Its purpose is to create a reusable visual reference for recognizing the setup in the future without the benefit of hindsight.

Suggested supporting fields:

- What was visible?
- What was the thesis?
- What triggered the entry?
- What would invalidate the idea?
- What was the intended management plan?

### 2. Outcome screenshot

Captured after the trade or session has developed. Hindsight is intentionally useful here.

Its purpose is to evaluate execution and management: whether the entry was early or late, whether the exit followed the thesis, whether the trade was held long enough, and what the market ultimately did.

Suggested supporting fields:

- What actually happened?
- How was the trade managed?
- Why was the position exited?
- Which execution errors are visible in hindsight?
- What should be repeated or changed next time?

The two screenshots must remain visibly labeled. The outcome image should never overwrite or masquerade as the information available at entry.

## Core hierarchy

```text
Library
└── Daily review
    ├── Shared market and session context
    ├── Trade 1
    │   ├── Order fills and calculated statistics
    │   ├── Entry-context screenshot
    │   ├── Outcome screenshot
    │   ├── Thesis, management, outcome, and lesson
    │   └── Tags
    ├── Trade 2
    ├── Trade 3
    └── Daily summary
```

## Initial scope

- Create and browse daily reviews.
- Upload order fills and group them into trades within a day.
- Correct, split, or merge automatically grouped executions.
- Upload and label entry-context and outcome screenshots.
- Record structured review notes and tags.
- Calculate a restrained set of execution statistics from fills.
- Write a final daily summary across all trades.
- Search and filter the public library.
- Give every daily review and individual trade a stable web page that people and external AI tools can browse by URL.

## Explicitly out of scope initially

- Reimplementing TradingView or building an interactive charting system.
- Drawing and annotation tools.
- Real-time market-data visualization.
- A large dashboard of loosely useful metrics.
- Automated broker integrations before CSV ingestion is dependable.
- Social feeds, leaderboards, or engagement mechanics.

Historical market context can initially be preserved in uploaded screenshots. Market-data integrations may later support validation and additional statistics, but they are not required for the core review experience.

## Product test

Before adding a feature, ask:

> Does this help explain the context, thesis, execution, management, outcome, or lesson of a trading day?

If not, it probably does not belong in the core product.

## AI access principle

No separate AI workflow is required. Shared daily-review and trade pages should use clear, semantic HTML, include the written review and full-resolution screenshots, and have stable URLs. The user can give those ordinary links to an external AI just as they would give them to another person.

## Dependency compatibility

Keep `next` and `eslint-config-next` on the same release. ESLint remains on the
latest 9.x release because the current Next.js lint plugins do not all support
ESLint 10 in their peer dependency ranges.

The `esbuild` override keeps Drizzle's legacy TypeScript configuration loader on
a patched release and satisfies Vite's optional peer range. After changing it,
run `npm run check`, `npm run build`, and `npx drizzle-kit check` with a
`DATABASE_URL` set; the consistency check does not connect to that database.
