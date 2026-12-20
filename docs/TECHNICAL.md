# Rainbound — Technical documentation

How Rainbound is built, configured, run and deployed. For an overview of the app with screenshots, see the [README](../README.md).

**Contents:** [Feature reference](#feature-reference) · [Tech stack](#tech-stack) · [Architecture](#architecture) · [Production deployment](#production-deployment) · [Environment variables](#environment-variables) · [Running locally](#running-locally) · [Available scripts](#available-scripts) · [Project structure](#project-structure) · [Design & prototyping](#design--prototyping)

## Feature reference

- Responsive personal book library
- Accounts with username or email login; open sign-up with manual approval
- Forgot password by email, change email and password in Settings, download all your data (JSON) and delete the account (files and covers included)
  (each approved user has their own shelf)
- Book cards with cover images
- Spine view: every spine has a bookmark ribbon whose color (the same status
  colors as the cover view) and tip show the status (flat: want to read,
  V: reading, round: read, torn: abandoned); spines avoid the status colors so
  the ribbon always stands out, and the status filter buttons show the same
  ribbons as a legend
- Spine color: automatic (stable hash) or picked by the owner (`SpineColorPicker`
  on the book page; `Book.spineColor`). Series volumes use the series color
  (`Series.spineColor`, picked on the series page or on any volume's page);
  palette in `SPINE_COLORS` (`core/books/spineColors.ts`)
- Search by title or creator
- Filter books by reading status
- Reader bookmarks: forward-only "where I stopped" plus named bookmarks
- Reading session: clock, stopwatch and timer (presets or a typed time) in the
  reader footer and in a home widget, sharing the same session (stored in the
  browser only); an on-screen notice when the timer ends; each part can be
  hidden in the reader settings
- Reading streak: consecutive days reading a daily goal (10 min by default,
  adjustable). Counts the reader while in use and the session stopwatch/timer
  (for books read outside the app); a calendar day without the goal resets it.
  Shown in a home widget and in the reader footer, with a notice when the day
  is secured. The admin has a "Sequência" tab to test it on their own account
- Preferences that follow the account on any device: reader theme, EPUB text
  size and footer items, and the library view and sort (PDF/CBZ zoom and the
  home widget layout stay per device)
- Signed-in home: the rain window, greeting and "Continue" in a left column
  (after "Continue" on phones), the streak and the widgets on the right, and
  full-width sections below (small thoughts, recently added) with their own
  catalog and editor; saved per device
- Customizable home widgets: two carousels with tabs; each widget has a wide
  (top) and a side-by-side (bottom) version; layout saved per device. Widgets:
  books by status, reading now, recently added, queue, session, streak, almost
  there (over 70%), stalled (no progress for 30+ days, with resume/abandon),
  year activity (one square per day), minutes this week, recent activity (started, finished, streak milestones),
  new chapters, series in progress, shelves, favorites (top ratings and the star split), featured notes (the notes the owner picks with "Destacar no perfil" in the book's Notes tab, up to 12, in the order set by "Arrumar"; `BookNote.featuredPosition`, rules in core/books/featuredNotes.ts; notes of private books only for the owner), recent notes (owner only,
  never on the profile), the year in reading (finished per month, pages, average days to finish), records
  (hours, best day, average, favorite weekday, best streak), most read authors, the shelf by type, the week's
  release agenda (chapters by weekday), on this day (started/finished on this date in past years) and, owner only
  (never on the profile): what the people you follow are reading (public profiles), suggestions from "who read
  also read" based on your top ratings, missing volumes per series and the reactions your activity got (30 days).
  Book widgets (reading now, recently added, queue, almost there, stalled, series, shelves, favorites, featured notes, notes, year,
  following, missing volumes, agenda, on this day) can show covers
  or spines, chosen per tab in the editor; clicking a book opens a quick view
  (cover, status, progress, dates; for the owner also shelves, notes and
  shortcuts to the reader and the book page; visitors of a public profile see
  it without them)
- Add, edit, and delete books
- Storage limit per user for book files (1 GB by default, adjustable per user
  by the admin in "Users and storage": presets or a custom value, plus the
  total used against the 10 GB free R2 tier); deleting a book, replacing its file or removing only the file
  (the book stays on the shelf with its status and progress) frees the space in R2
- Reading statuses:
  - Want to read
  - Reading
  - Read
  - Abandoned

- Current page and total pages tracking
- Books without a file (physical, Kindle, other apps): log the current page
  (or a percentage) by hand on the book page; status moves to "Reading" on the
  first entry and to "Read" on the last page
- Status follows the in-app reader too: the first page turned moves the book to
  "Reading" and reaching 100% moves it to "Read"
- Reading progress indicator
- Book ratings
- Categories
- Personal notes: several per book, each with an optional page or chapter (BookNote; rules in `core/books/notes.ts`, actions in `app/(main)/library/[id]/noteActions.ts`, tab in `components/books/BookNotes.tsx`)
- Book cover uploads
- Responsive forms for desktop and mobile
- Persistent PostgreSQL database
- Server-side operations with Next.js Server Actions
- Installable app (PWA): service worker by Serwist (`app/sw.ts`, built by
  `app/serwist/[path]/route.ts` and served at `/serwist/sw.js`; registered by
  `components/offline/ServiceWorkerProvider.tsx`, not in development). It
  precaches the build code, the icons and `/offline`; pages and APIs always
  go to the network (nothing personal is cached), and without internet every
  page falls back to `/offline`. "Instalar app" in the account menu
  (Chrome/Edge prompt, iPhone steps)
- Offline reading: "Baixar para ler offline" on the book page stores the file,
  cover, progress, bookmarks and reader settings in IndexedDB
  (`lib/offline/`); `/offline` ("Livros no aparelho", also in the account
  menu) lists them and opens the reader in offline mode. Progress and bookmark
  changes made offline wait in a queue (listed on `/offline`, with "Sincronizar
  agora") and go to `POST /api/offline-sync` when
  the connection returns (a route, not a Server Action: the offline page may
  be from an older build). Signing out (or deleting the account) clears the
  downloaded books

## Tech stack

### Frontend & Backend

- **Next.js 16** — App Router, SSR, and Server Actions
- **React 19**
- **TypeScript**
- **Tailwind CSS 4**
- **Lucide Icons**
- **lucide-react-motion**
- **Motion** — scroll animations (home)
- **DOMPurify** — sanitizes EPUB chapters before rendering
- **Better Auth** — authentication (users and sessions stored in PostgreSQL via Prisma)

### Database

- **PostgreSQL 16**
- **Prisma 7**
- **Supabase**

### API

- **Hono** — HTTP API (`apps/api`), versioned under `/v1`
- **Zod** + **@hono/zod-openapi** — request validation and the OpenAPI document, from the contracts of each subject (`packages/core/src/<subject>/contracts.ts`)
- **Turborepo** + npm workspaces — monorepo tasks (lint, types, build) run only for what changed

### Infrastructure & Services

- **Docker Compose** — local development environment
- **Vercel** — production hosting and deployment
- **Cloudinary** — book cover image storage and management
- **Cloudflare R2** — book file storage (EPUB, PDF, CBZ)
- **Brevo** — transactional email (password reset, email change, access approval)
- **GitHub** — source control and CI/CD integration

## Architecture

Rainbound is a monorepo (npm workspaces + Turborepo) split into a web front end and an HTTP API that share the business rules:

```text
apps/
├── web/        Next.js: pages, components, reader, PWA (the site)
├── api/        Hono: REST API under /v1 (site and mobile app)
└── mobile/     Expo (React Native): the mobile app, another client of the API
packages/
├── core/       The domain, one folder per subject (books, series, streak, social, works...): pure rules at the root of each, server code in its server/ folder; no Next.js inside
└── db/         Prisma: schema, migrations and the generated client
```

The site never touches the database or the storage services: every read and write goes through the API.

- **Writes**: Server Actions in `apps/web` only forward to the API (`apiAction`/`apiActionResult` in `apps/web/lib/api/server.ts`, which pass the person's cookie) and then refresh the pages (`revalidatePath("/", "layout")`). The rules live in `packages/core` as use cases in each subject's `server/` folder (`streak/server/commands.ts`, `books/server/noteCommands.ts`...); the ones that coordinate several subjects (create or delete a book, series batches, bulk actions, Explorar shortcuts) are in `library/server/`.
- **Reads**: pages call the API from the server (`apiRequest`; `apiPageData` turns a 404 into the Next.js not-found page). Page data comes from `packages/core/src/pages/server/*`; each widget has a loader in `packages/core/src/pages/server/widgets/` served by `GET /v1/users/{id}/widgets/{widget}`. Responses are typed with the return type of the core function (`apiRequest<Awaited<ReturnType<typeof f>>>`, a type-only import), and ISO dates come back as `Date`.
- **Browser routes** that must stay same-origin (sendBeacon progress and reading time, offline sync, catalog search, account export, notifications count) are Next.js route handlers that forward to the API (`apps/web/lib/api/route.ts`).
- **Login**: `/api/auth/*` on the site is a pass-through to the API's Better Auth (`apps/web/lib/api/proxy.ts`), so the session cookie stays on the site's domain. `getCurrentUser` reads `/v1/me`. The daily access ping (`/api/acesso`) also renews the session cookie (the API's refreshed cookie would otherwise never reach the browser).
- **Old app versions**: an installed app can stay months on an old version while the API moves on. Two safeguards: (1) clients parse responses with `parseResponse` (`packages/core/src/common/parseResponse.ts`, used by `apiFetch` in the app and `apiRequest` in the site): a new field is ignored by zod anyway, and an unknown value inside a list (a new notification type, activity kind or status) drops only that item instead of failing the whole response; any other mismatch is still an error. (2) The app sends its version in `X-App-Version` (`core/common/appVersion.ts`) and the API answers 426 `APP_OUTDATED` below `APP_MIN_VERSION` (`apps/api/src/http/appVersion.ts`); the app then covers everything with the update screen (`lib/appUpdate.ts`, `components/common/UpdateRequired.tsx`). Rule: response changes are additive; removing or renaming a field the app reads, or changing its meaning, waits until `APP_MIN_VERSION` is past every version that reads it.
- **Client IP** (rate limits, reports, access log; `apps/api/src/http/clientIp.ts`): a client-sent header is never trusted on its own. The site forwards the visitor's IP in `x-client-ip` together with `INTERNAL_API_SECRET`; behind Caddy (`API_TRUST_PROXY=true`) the API takes the last `x-forwarded-for` hop; otherwise the socket address. Better Auth reads only `x-client-ip`, which the API rewrites on every request.
- **Boundary**: an ESLint rule in `apps/web` and in `apps/mobile` (`@typescript-eslint/no-restricted-imports`) rejects runtime imports of `@rainbound/db` and of the server modules of the core; `import type` is allowed (the app also rejects types from `@rainbound/db`, keeping only `@rainbound/db/enums`). The app's lint uses `eslint-config-expo` and runs in `npm run lint` with the site's.

- **Sessions**: Better Auth is configured once (`createAuth` in `packages/core/src/auth/server/auth.ts`). The web adds `nextCookies`; the API adds `bearer` (token in the `Authorization` header) and `expo` (`@better-auth/expo`: the app's session, kept in the device's secure storage and sent as a cookie header), and trusts the app's origin (`rainbound://`; outside production also Expo Go, `exp://`). Same database, secret and cookie, so a session created on the site is valid in the API.
- **Runtime** (`packages/core/src/common/server/runtime.ts`): background tasks run detached and catalog lookups are cached in memory in the API process. The adapters can be swapped (`configureRuntime`) if the core ever runs inside a serverless function again.
- **API conventions**: every error is `{ error: { code, message } }`; core errors map to status codes (`NotFoundError` → 404, `RuleError` → 400, `StorageLimitError` → 413). A use case that refuses with `{ error }` goes through `rule()` (400) and one that returns `null` for something missing or not visible goes through `found()` (404); the site turns them back into `{ error }` and `null` (`apiActionResult`, `apiRequestOrNull`). Responses are described by zod schemas in the `contracts.ts` of each core subject (`books/contracts.ts`, `series/contracts.ts`, `social/contracts.ts`...; page data in `pages/contracts.ts`, widget data in `pages/widgetContracts.ts`): `endpoint()` makes the handler return type match the schema at compile time and, outside production, logs any response that does not match it. Responses that are still site-specific (page views, widgets, admin) are marked as such in the OpenAPI document. Cookie requests that change data from a browser must come from an allowed origin (CSRF guard); CORS allows only `API_CORS_ORIGINS`. The OpenAPI document is served at `/v1/openapi.json`.

### Local Development

```text
Docker Compose
      │
      ├── Next.js (web, :3000) ──► API (Hono, :4000)
      │                               │
      └───────────────────────────────┴──► PostgreSQL
```

Docker provides an isolated development environment containing the web app, the API and the database.

### Production

```text
                  GitHub
                     │
                     ▼
                  Vercel
                     │
              Next.js Application
                │           │
                ▼           ▼            ▼
           Supabase     Cloudinary   Cloudflare R2
           PostgreSQL   Book Covers  Book Files
```

The application source code is hosted on GitHub and automatically deployed to Vercel.

Next.js handles the application, server-side rendering, and server actions. Prisma provides database access, while Supabase hosts the production PostgreSQL database.

The API (`apps/api`) runs as a Docker container (`apps/api/Dockerfile`, built from the repository root). It is not deployed yet: it must run close to the database (São Paulo), and the Next.js app reaches it through `API_URL`.

Cloudinary is used to store and manage uploaded book covers instead of storing image files directly in the application or database.

Book files (EPUB, PDF, CBZ) live in Cloudflare R2. They never pass through the Next.js server: the browser uploads and downloads them directly with short-lived presigned URLs generated by the server.

## Production deployment

The production environment is hosted using **Vercel**, **Supabase**, **Cloudinary**, and **Cloudflare R2**.

### Vercel

Vercel hosts the Next.js application and handles production deployments directly from the GitHub repository.

Every new commit pushed to the configured production branch can trigger a new deployment, making the deployment workflow simple and integrated with source control.

Environment variables such as database credentials and Cloudinary API credentials are configured directly in the Vercel project rather than being committed to the repository.

Serverless functions run in `gru1` (São Paulo), set in `vercel.json`, next to the Supabase database (`sa-east-1`, São Paulo). Every database query is a round trip from the function, so the two must stay in the same area; if the database ever moves, move the function region with it.

Every response carries security headers (`headers()` in `next.config.ts`): `frame-ancestors 'self'` and `X-Frame-Options: SAMEORIGIN` (no framing by other sites; the EPUB iframe is same-origin), `nosniff`, `Referrer-Policy`, a `Permissions-Policy` turning off camera, microphone and location, and HSTS in production.

### API on the VPS

The API runs on a VPS as a Docker container. The VPS is shared with another app, so HTTPS is handled by a single Caddy that lives outside this repository (`~/edge` on the server): it owns ports 80 and 443 and reaches the API over the Docker network `edge` at `rainbound-api:4000`. The API publishes no ports. The VPS never builds or clones this repository: it only pulls the image.

- `deploy/vps/` holds what lives in `~/rainbound-api` on the server: `docker-compose.yml` (the API on the `edge` network and a one-off `migrate` service) and `.env.example` (the API variables; the real `.env` stays only on the VPS). The repository is the source of truth: every deploy copies `docker-compose.yml` to the server, so don't edit it there.
- `.github/workflows/deploy-api.yml` runs on every push to `main` that touches the API, the packages it uses or `deploy/vps/`: it builds `apps/api/Dockerfile` on the runner (`rainbound-api:<commit SHA>`), copies the compose file and sends the image straight to the VPS over SSH (`docker save | docker load`, no image registry), tags it `latest` (the compose file uses it, with `pull_policy: never`), runs `docker compose run --rm migrate` (`prisma migrate deploy` with the VPS `.env`, so the database password never goes through GitHub), restarts the API and keeps only the 3 most recent images (to roll back: `docker tag rainbound-api:<commit> rainbound-api:latest && docker compose up -d api`). Base images come from the official ECR Public mirror (`public.ecr.aws/docker/library/...`), since Docker Hub rejects anonymous pulls from GitHub runners.
- Repository secrets: `VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY` (a deploy key) and `VPS_KNOWN_HOSTS` (output of `ssh-keyscan <host>`). The job uses the `production` environment, so it can require approval in GitHub.
- Migrations now run right after the merge, while Vercel deploys the site. Keep them backward compatible (add first, remove in a later release), since the old site and the new database overlap for a moment.
- The site on Vercel uses Root Directory `apps/web`; `apps/web/vercel.json` builds only the site and skips deploys when a commit touches nothing under `apps/web` or `packages`.

First deploy:
1. On the VPS: the shared Caddy (`~/edge`) and the `edge` network must already exist (they are set up once for the whole server, outside this repository). Create `~/rainbound-api/.env` from `deploy/vps/.env.example` (the workflow copies the compose file and the image).
2. Point the API domain (DNS `A` record) to the VPS and enable its site in the shared Caddy (`~/edge/sites/rainbound.caddy`, which proxies to `rainbound-api:4000`), then reload Caddy.
3. Add the repository secrets and run the "Deploy da API" workflow by hand (`workflow_dispatch`); check `https://<API domain>/health`.
4. On Vercel: set Root Directory to `apps/web` and the variables `API_URL`, `PUBLIC_API_URL`, `INTERNAL_API_SECRET` and `BETTER_AUTH_URL`; remove the database, storage and email secrets (they live only on the VPS now).
5. Merge `develop` into `main`.

### Supabase

Supabase provides the production PostgreSQL database used by Rainbound.

Prisma connects to Supabase PostgreSQL through its connection poolers, allowing the application to work with the database in a serverless production environment.

The database schema and migrations are managed with Prisma.

### Cloudinary

Cloudinary handles book cover storage.

When a book cover is uploaded, the image is sent to Cloudinary and the resulting URL and public identifier are stored with the book record in PostgreSQL.

This keeps image files separate from the application server while allowing covers to be efficiently delivered through Cloudinary's infrastructure.

### Authentication

Authentication uses **Better Auth** with the Prisma adapter, so users, sessions and passwords live in the app's own database (local Docker Postgres in development, Supabase in production). No extra service or project is needed.

- Sign in with **username or email** and password (username plugin).
- Anyone can request access at `/cadastro`; the account starts as `PENDING` and only sees the waiting screen until the admin approves it at `/admin`.
- The account created with `ADMIN_EMAIL` is approved and made admin automatically, and receives the books created before authentication existed.
- Every page, Server Action and API route checks the session and only touches the current user's books. `proxy.ts` only redirects visitors without a session cookie to `/login`.
- The Explorar (`/explorar`, work and series pages included) is open to visitors (no account or a request not yet approved): pages use `getViewerId()` (approved user id or null) and the `lib/works` functions take `viewerId: string | null`. Visitors see everything except what belongs to the viewer (shelf badges, people you follow, "hide what I have", "Ajustar antes"); "Quero ler" and "+ Série na estante" link to the login (`loginHref` in `core/auth/links.ts`), which returns to the work or series page. The actions still require an approved user.
- Animations use `motion` (already a dependency). `MotionProvider` (components/common, in the root layout) sets `reducedMotion="user"`, so with the system's reduce-motion setting transforms and layout changes happen at once; CSS animations follow the reduce-motion rule in app/styles/base.css. Entry in sequence is CSS (`.shelf-item-in` with `--i`, fill `backwards` so it never holds the transform motion uses for layout), so it runs before hydration. Series list, series page progress bar (`.bar-grow`) and the volume grid (`SeriesVolumeGrid`, items as `{ key, content }`; page change swaps like the library filters) follow the same entry. Reading streak: numbers count up when shown and when they change (`AnimatedNumber`), today's square fills from the bottom when the goal is met with the week on screen (`.day-fill-up`), the "Dia garantido!" notice drops in, goes back up when it closes (`AnimatePresence`) and rains on a milestone until it closes (`STREAK_MILESTONES`, core/streak/rules.ts), progress bars fill when shown (`.bar-grow`). Windows (`modalClass`: `.modal-frame`) rise in with the scrim fading in; closing through Esc, the X, a backdrop click or `ModalCancelButton` slides them out first (`useModalExit`, `data-closing`), while a parent unmounting them (after saving) closes at once. The active tab mark slides between tabs (`TabMark`, `layoutId`: Navbar, PageTabs, home carousel, book page tabs); the account menu and the notifications panel drop from their button (`DROPDOWN_MOTION`); the bell swings when the unread count goes up. Social: the heart pops when liking and counts slide (`SlidingNumber`: likes, followers on the profile header), the follow button text slides on change, and comments and replies open room when they arrive (posted, "see the whole conversation", "see replies") and close when they leave (`ROW_MOTION` in `ActivityComments`; nothing animates on load). Explorar: grid cards drop in on load (`.shelf-item-in`); showcase row cards drop in on load or, for rows further down, when they reach the screen (`RevealOnView`: `data-pending` hides `.reveal-item`, `data-revealed` plays `row-item-in`; without JavaScript everything stays visible); the ranking podium steps rise in order 3rd, 2nd, 1st with the covers dropping on them (`.podium-step`, `.podium-top`, `--d`); right after "Quero ler" the check draws itself (`pathLength`). Only `transform`/`opacity` (and height for collapsing), 150–300 ms, ease `[0.2, 0.8, 0.2, 1]`: dry, physical, no springy bounce.
- Explorar numbers are precomputed in the `explore_item_stats` materialized view (migration `explore_item_stats`): one row per work or shared series with readers, ratings, trending, wanting and four weighted ratings (overall mean per mode, and per mode and type, so `?tipo=` ranks like the live query). Lists of everyone read it with indexes instead of aggregating every book per visit (≈5 s → ≈10 ms for the showcase at 250k books in a local benchmark); "people you follow" and shelf lists aggregate live. `core/works/server/stats.ts` refreshes it in the background (`after`): after the link functions (create, series, delete, privacy), account deletion and admin relink, and on a visit when it is older than 5 min (rating and status changes arrive this way). The view repeats `TRENDING_DAYS`, `RANKING_MIN_RATERS` and the `COMPLETED` rule: changing them needs a new migration recreating the view.
- Login and sign-up attempts are rate limited (stored in the database, so it works across serverless instances).
- **Email** goes through the Brevo API (`core/common/server/email.ts`, a plain `fetch`): password reset (`/esqueci-senha` → `/redefinir-senha`, link valid for 1 hour, signs out every device), email change confirmation (only changes after the link is clicked), access approved, and a new request warning to `ADMIN_EMAIL`. Emails are sent after the response (`after`). Without `BREVO_API_KEY`, they are printed to the terminal with the links.
- **Email confirmation**: sign-up sends a confirmation link (back to `/aguardando`); the admin can only approve confirmed requests, and the new request email to `ADMIN_EMAIL` goes out after confirmation (`afterEmailVerification`). Accounts with an unconfirmed email get a red dot on the navbar avatar, on the Settings menu item and on the Account tab, and Settings shows "E-mail não verificado" next to the email with a "Verificar e-mail" button. Signing in does not require a confirmed email.
- **Terms and privacy**: sign-up requires confirming age (18+) and accepting the Terms of Use and Privacy Policy (`termsVersion` is checked in the `user.create.before` hook; `termsAcceptedAt` is saved). Accounts without the current `LEGAL_VERSION` see a notice pinned to the bottom of the screen until they accept. Access logs (`AccessLog`: IP, user agent, email at the time; no foreign key, so they outlive account deletion) are written on each login (`session.create.after` hook) and, for signed-in use, on the first visit of each day and on every IP change: `AccessPing` (main layout and reader) calls `POST /api/acesso` at most every 30 min per tab, and the route answers without touching the session or database while the `rainbound-access` cookie (day + IP hash) matches. Rows older than 6 months are deleted on every write.
- **Reports**: `/denunciar` (open to visitors, honeypot, 5 per IP per hour) stores a `Report` and emails `ADMIN_EMAIL`; the first time a report is saved as resolved or dismissed, the reporter gets one email with the decision (`reporterNotifiedAt`); the admin reviews them at `/admin?aba=denuncias` (status, note, responsible account; resolved reports count as strikes). Each report has "Remover conteúdo": delete the comment linked in the URL, remove a book file or cover of the responsible account (the cover also leaves Explorar works and series), reset name/bio/avatar, suspend the account; every action is appended to the report note. "Denunciar" links (`reportHref`) sit on other people's comments, visited profiles and Explorar work and series pages.
- **Bug reports**: "Relatar um bug" in the account menu opens `/relatar-bug?url=<current page>` (approved users only). It stores a `Report` with `kind: BUG` (description plus browser and screen size), emails `ADMIN_EMAIL` and shows up in the same admin tab ("Denúncias e bugs") without the content moderation tools or the responsible account: only a note and "Marcar como resolvido"/"Reabrir" (`BugReviewForm`, `reviewBugReport`). States: "Não visto" (open, `seenAt` empty), "Visto" (set by `markBugsSeen`, in `after()`, the first time the tab shows it) and "Resolvido". The avatar badge counts pending access requests, open reports and unseen bugs (`countPendingReports`). The reporter gets an email only when the bug is marked resolved. `/denunciar` does not accept `BUG` (`isComplaintKind`).
- **Settings → Seus dados**: download everything as JSON (`/api/conta/exportar`) and delete the account with the password; the database cascades from `User`, and the R2 files and Cloudinary covers are removed after (`core/account/server/account.ts`). The admin account cannot be deleted there.

### Brevo

1. Create a free account at brevo.com (300 emails a day).
2. **Senders, Domains & Dedicated IPs → Senders**: add the address emails come from and confirm it (a personal address works without a domain; with your own domain, authenticate it for better delivery).
3. **SMTP & API → API Keys**: create a key and set `BREVO_API_KEY`; set `EMAIL_FROM` to the confirmed sender.

### Cloudflare R2

R2 stores the book files (up to 200 MB each) under `books/<userId>/<uuid>.<ext>`. Downloads from R2 have no egress fees.

Upload URLs are signed with the file's `Content-Length`, so R2 refuses a body of another size. Every upload URL handed to the browser is recorded in `PendingUpload` (`core/books/server/pendingUploads.ts`): until a book points to the file it counts toward the user's storage, and after 3 hours without a book the file is deleted from R2 (cleanup runs, 50 at a time, whenever someone requests an upload URL). Deleting the account also removes these files.

- Use one bucket for local development and another for production.
- Create an API token with **Object Read & Write** limited to the bucket.
- Configure the bucket CORS policy so the browser can upload and read files:

```json
[
  {
    "AllowedOrigins": ["http://localhost:3000", "https://your-production-domain"],
    "AllowedMethods": ["GET", "PUT", "HEAD"],
    "AllowedHeaders": ["Content-Type"],
    "ExposeHeaders": ["Content-Length", "ETag"],
    "MaxAgeSeconds": 3600
  }
]
```

## Environment variables

Create a local `.env` file with the required environment variables:

```env
DATABASE_URL=
DIRECT_URL=

BETTER_AUTH_SECRET=   # openssl rand -base64 32
BETTER_AUTH_URL=      # http://localhost:3000 locally, the site URL in production (also the base of absolute links: emails, robots.txt, sitemap, metadataBase; core/common/siteUrl.ts)
ADMIN_EMAIL=          # account created with this email is approved as admin; also gets new access request emails

BREVO_API_KEY=        # optional locally: without it, emails are printed to the terminal
EMAIL_FROM=           # sender address confirmed in Brevo

R2_ACCOUNT_ID=
R2_ACCESS_KEY_ID=
R2_SECRET_ACCESS_KEY=
R2_BUCKET=

CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

METRON_API_TOKEN=     # optional: API token from a free metron.cloud account (account page), for comic search

API_URL=              # where Next.js finds the API (http://localhost:4000 locally; Docker Compose sets it)
PUBLIC_API_URL=       # the API as the browser sees it, for real-time notifications (http://localhost:4000 locally, https://api.rainbound.cloud in production; empty: the bell only polls)
API_CORS_ORIGINS=     # sites allowed to call the API from a browser, comma-separated (default: BETTER_AUTH_URL)
PORT=                 # API port (default 4000)
INTERNAL_API_SECRET=  # shared by the site and the API: lets the API trust the client IP the site forwards (x-client-ip)
API_TRUST_PROXY=      # "true" when the API sits behind a reverse proxy that appends the client IP to x-forwarded-for (Caddy)
APP_MIN_VERSION=      # Lowest mobile app version the API accepts (e.g. "1.2.0"); older apps get 426 APP_OUTDATED. Empty: nobody is blocked
```

The `.env` lives at the repository root; the web app (`next.config.ts`), the API (`src/env.ts`) and Prisma (`packages/db/prisma.config.ts`) all read it from there.

For production, these variables should be configured through the hosting platform rather than committed to the repository.

A `.env.example` file is included as a reference without exposing credentials.

## Running locally

### Requirements

- Node.js
- Docker Desktop
- Docker Compose
- Git

### Start the development environment

From the project root, create the `.env` from the example and fill it in (see [Environment Variables](#environment-variables)):

```bash
cp .env.example .env
```

Then start everything:

```bash
docker compose up --build
```

The application will be available at:

```text
http://localhost:3000        site (Next.js)
http://localhost:4000        API (OpenAPI document at /v1/openapi.json)
```

Docker Compose starts the Next.js application, the API and the PostgreSQL database (the API generates the Prisma Client; the site waits for it to be healthy). After a `git pull` that changes dependencies, rebuild with `docker compose up --build -V` (node_modules lives in an anonymous volume).

Inside Docker, `DATABASE_URL` and `DIRECT_URL` always point to the container's PostgreSQL (set in `docker-compose.yml`); the values in `.env` are only used when running outside Docker.

### Database Commands

Create and apply a migration after changing `packages/db/prisma/schema.prisma`:

```bash
docker compose exec api npm run db:migrate -- --name describe-your-change
```

Regenerate the Prisma Client:

```bash
docker compose exec api npm run db:generate
```

Check running services:

```bash
docker compose ps
```

Stop the development environment:

```bash
docker compose down
```

To also remove the PostgreSQL Docker volume:

```bash
docker compose down -v
```

## Available scripts

Run from the repository root (Turborepo runs each task in the packages that have it, generating the Prisma Client first):

```bash
npm run dev          # Site and API in watch mode
npm run dev:web      # Only the site
npm run dev:api      # Only the API
npm run dev:mobile   # The app: opens in the Rainbound development build (see below); the phone reaches the API on this computer at port 4000 (or EXPO_PUBLIC_API_URL in apps/mobile/.env)
npm run dev:mobile:go # The same in Expo Go (scan the QR code), for a phone without the development build
npm run lint         # ESLint
npm run typecheck    # TypeScript in every package (web runs next typegen first)
npm run build        # Production build of the site
npm run db:generate  # Generate the Prisma Client
npm run db:migrate   # prisma migrate dev (only with permission)
npm run db:deploy    # prisma migrate deploy
```

### App on an iPhone without a paid account

Expo Go can't change native settings (Info.plist, native libraries), so the app also has a development build: the Rainbound app itself with `expo-dev-client`, which loads the code live from `npm run dev:mobile`. Without the paid Apple Developer Program and without a Mac:

1. **Build in the cloud, unsigned.** `.github/workflows/ios-unsigned.yml` runs on a GitHub macOS runner (free and unlimited, the repository is public): `expo prebuild`, CocoaPods and `xcodebuild` with code signing off, then uploads `Rainbound-dev.ipa` (or `-release`) as an artifact for 14 days. Run it from the Actions tab ("App iOS sem assinatura", variant `dev` or `release`); while it isn't on the default branch, a push that changes the workflow on `feature/app-dev-build` builds `dev`. Build again only when a native library is added or `app.json` changes.
2. **Sign and install on the PC or the phone, with a free Apple ID** (preferably a secondary one, only for this): Sideloadly (Windows, by cable or Wi-Fi) or SideStore (on the iPhone, renews by itself after a one-time pairing). The first connection needs the cable once (Apple Devices from the Microsoft Store provides the driver), to trust the computer and turn on Wi-Fi sync.
3. On the iPhone, once: Settings → Privacy & Security → Developer Mode on, and Settings → General → VPN & Device Management → trust the Apple ID.

Limits of a free Apple ID: the app stops opening after 7 days (reinstall or renew; data stays), at most 3 such apps, and no push notifications, TestFlight or App Store (those need the paid program).


On Vercel, the project's Root Directory is `apps/web`; `apps/web/vercel.json` builds with `turbo run build --filter=@rainbound/web` from the repository root.

## Continuous integration

GitHub Actions (`.github/workflows/ci.yml`) runs on every pull request to `develop` or `main`, on every push to them, and by hand (`workflow_dispatch`). Three jobs run in parallel:

- **Lint e tipos**: `turbo run lint typecheck` (generates the Prisma Client first; in the web app, `next typegen` creates `next-env.d.ts` and the route types, which are not versioned, before `tsc --noEmit`).
- **Build**: `turbo run build` with placeholder environment variables and a throwaway `BETTER_AUTH_SECRET`. The build needs no database or service credentials.
- **Migrations**: applies every migration to an empty Postgres 16 (a service container in the runner) with `npm run db:deploy`, then `prisma migrate diff --exit-code` (`npm run migrate:diff -w @rainbound/db`) fails if `schema.prisma` changed without a migration.

The workflow uses no secrets and never touches production. Deployment stays with the Vercel Git integration; to block merges while CI is red, require the three checks in the GitHub branch protection rules for `develop` and `main`.

## Project structure

```text
apps/web/                Next.js site: app/, components/, lib/ (only what is tied to the browser or to Next.js), proxy.ts, public/
apps/mobile/             Expo app (SDK 58, React Native, Expo Router): app/ (screens: _layout, index (where to go), login, aguardando, livro/[id] (book page, full screen), ler/[id] (the reader: downloads the file to the app cache and opens it), notificacoes (full screen), (app)/ with the tabs: index (Início), estante, explorar, pessoas, conta), components/ (folders mirror the site's: common/: Screen, Title, Button, TextField, LoadingScreen, Avatar, BottomSheet, CarouselTabs, PageDots, StepButtons; books/: BookSpine, Cover (with the spine-colored placeholder), Plank (shelf and card versions), BookSheet (the tapped book, used by the bookcase, the widgets and the sections: status, shelves and "Abrir livro" only for the viewer's own books) and the book page parts (StatusPicker, LogProgress, BookDetails, BookNotes); library/: the bookcase (ShelfRow: one plank per shelf scrolling sideways; SpineCase: full bookcase in packed rows, virtualized; CoverCard and CoverGrid: covers, 48 at a time; LibraryHeader, LibraryTabs, LibraryToolbar, FilterSheet, SelectionBar, SelectionActions, SeriesCard); home/: HomeWindow, CompactHeader, ContinueCard, the sections at the end (Thoughts as a stack of cards, Collection shelf, HomeSectionsEditor full screen; kept on the device in lib/home/sections.ts); rain-window/: sky, skyline, rain, glass drops and impacts, parallax; reading-streak/: streak drop, banner, sheet, goal and the reading session; notifications/; widgets/: the Início widgets, TopCarousel (wide, one tab per page) and BottomCarousel (side by side, every widget in one row), WidgetSlot, WidgetActionsSheet (hold a widget: look, move, remove, open the editor), editor/ (WidgetsEditor full screen with the tabs, WidgetOptionsSheet and WidgetCatalogView; pure edits in packages/core dashboardLayoutEdits.ts), WidgetNewsNotice, parts/ like the site's, and one component per widget for all 27, registered in registry.tsx), lib/ (config: API address; auth: Better Auth with the Expo plugin; api: fetch with the session and time zone; session: useMe; useScreenActive: tab in focus and app in the foreground; library/: queries, actions, useLibraryState (the same core as the site: resolveLibraryPage, buildShelfTabs, buildShelfGroups), selection; books/: queries (book page, quick view, refreshBook also refreshes the Início; the progress texts come from packages/core books/progressLabels.ts, like the site); widgets/: layout kept on the device in AsyncStorage with the core format, and useWidgetData on the same API route as the site, useLayoutDraft copied from the site editor), theme/ (palette.ts: the Dark theme colors, read from packages/core/src/theme/palette.json, the same file tailwind.config.js uses; fonts.ts: the site fonts). NativeWind 4 (Tailwind 3, only here). Imports only the client part of packages/core (outside the server/ folders: pure rules, each subject's contracts, enums from common/enums.ts); its ESLint blocks server/ and the database, even type imports The reader: components/reader/ (Reader with header, footer and panels; engines/: ComicReader and WebtoonReader native, reading the CBZ piece by piece through the zip index in lib/reader/comicArchive.ts; WebEngine hosts EPUB and PDF in a WebView), reader-web/ (the WebView pages, no React, using the same epub-ts and pdf.js as the site; scripts/build-reader-web.mjs bundles them into one HTML each, written to lib/reader/web/generated.ts, not versioned, before start, lint and typecheck), lib/reader/ (file download, progress, bookmarks, settings from the account, WebView message types).
apps/api/                Hono API: src/app.ts (middlewares, Better Auth, /v1 routes, OpenAPI), src/routes/ (one file per area; index.ts lists them), src/http/ (endpoint() helper: access, validation, OpenAPI; errors, session, CSRF, time zone), Dockerfile
packages/core/src/       The domain, one folder per subject (tree below). Two rules, checked by `npm run lint` (scripts/check-modules.mjs): files outside `server/` are pure (no database, Node or server code: they serve the site, the app and the API; tsconfig.client.json also compiles them alone, without the database; `npm run build:package -w @rainbound/core` builds that same pure part into `dist/` as the package the app will install once it leaves the monorepo, and checks it carries no `server/`, database, Node or unexpected dependency; nothing is published, and CI runs it), and each subject imports only the subjects listed for it in DEPENDS_ON, which has no cycles (common ← books ← series, shelves... ← social, works ← library ← pages). `pages/` is the top layer: data of each page and one loader per widget
packages/db/             prisma/ (schema and migrations), generated/ (Prisma Client, not versioned), src/client.ts (the PrismaClient)
```

Paths below are relative to `apps/web/` (app/, components/, lib/); the core has its own tree after them. What stayed in `apps/web/lib/`: auth client and session helpers (through the API), browser-only book helpers (client upload, cache, comic compression, RAR worker, file cover), offline storage (IndexedDB, queue, install), theme application, `streak/timeZone.ts` (device time zone cookie), `api/` (server client, route forwarding, auth proxy, Explore sections), `swipe.ts` and `useNow.ts`.

```text
app/
├── (auth)/             Login, sign-up (access request), waiting screen, forgot password (esqueci-senha) and new password (redefinir-senha)
├── (main)/             Pages with Navbar and Footer; page.tsx is the home (signed in: rain window column, streak, widgets and sections; /dashboard redirects here) and actions.ts saves its per-device layout
│   ├── configuracoes/  Settings (opened from the avatar menu): account (avatar, username, email and password), profile privacy, appearance (site theme), reader and library preferences, tutorials (turn each one back on), your data (download, delete account) (?aba=conta|perfil|aparencia|leitor|estante|tutoriais|dados)
│   ├── termos/, privacidade/  Terms of Use and Privacy Policy (public; data from core/legal/info.ts)
│   ├── denunciar/      Report form (copyright, abuse; open to visitors) and its server action
│   ├── relatar-bug/    Bug report form (account menu) and its server action
│   ├── admin/          Admin only: access requests (approve / reject), users' storage (?aba=usuarios), reports (?aba=denuncias), streak tests (?aba=sequencia) and Explorar links (?aba=explorar: books linked to shared works, "reconnect" button)
│   ├── library/        Library (shelves view, one shelf with ?tipo= / ?prateleira=; status filter ?status= (?status=todos: all) and "Sem séries" ?series=ocultar|mostrar, which hides series volumes, shown only to people with a series; without the params the last choices saved in User.preferences.library.status and .hideSeries apply), new book (or a whole series with ?modo=serie), book details, series shelf (?tipo=series, a tab of the library: series cards with the library search and status filter, paginated; series/ only redirects there) and series page (series/[id]) and server actions (bulkActions.ts: bulk status, privacy, shelf and delete for the selected books and shelves; shelves/actions.ts: create, edit, delete shelves and put books on them; series/actions.ts: create a series with its volumes, edit a series, delete a series with or without its volumes; series/bookActions.ts: put existing books into a series or take them out; series/batchActions.ts: skip or replace a volume while editing a batch, volume covers; [id]/actions.ts: save, delete, privacy; [id]/progressActions.ts: manual reading and chapter log)
│   ├── explorar/       Explorar: everyone's works and series with readers and ratings, comparing like with like: Vitrine and Rankings come in two versions (?ver=series), works (series volumes included, compared with standalone works) or whole series; the Catálogo (?aba=catalogo) mixes them (?mostrar=obras|series splits) (anonymous, public books only). Obras: showcase (featured carousel, one slide per row, auto-advancing with arrows + rows: trending, top rated, new, most wanted; ?lista= opens the full grid, ?q= searches); Rankings (?aba=rankings): podium of the top rated, most read and trending, everyone or only who you follow (?quem=seguindo); type filter (?tipo=); community numbers on top (reading time this week, finished readings this month); "Por prateleira": shelf names used by 2+ people (?prateleira= opens the grid). Rows include "Quem você segue está lendo" (public profiles only); the showcase ends with a link to the Catálogo. Catálogo (?aba=catalogo): every work and series with works/series filter, sort (?ordem=az|lidas|notas|novas), minimum rating (?nota=3|4), "hide what I have" (?esconder=minhas), type, search and pagination. obra/[id]: work page; serie/[id]: series page (volumes, ratings, people you follow, "also read"); obra/[id] details (rating and status breakdown, reading now, time to finish, completion rate, shelf names, people you follow, "also read"); actions.ts: "Quero ler" (adds the work to your shelf)
│   ├── atividade/[key]/ One activity with its likes and the whole conversation (opened from notifications and by clicking an activity)
│   ├── notificacoes/   All notifications by day (loads more on scroll)
│   ├── pessoas/        People: activity feed (you + who you follow, newest first, with likes and comments) and search (name or @username)
│   └── u/[username]/   Public profile (avatar, bio, follow, numbers, widgets chosen by the owner; private profiles show only the header), plus seguidores/ and seguindo/ lists (open as a modal over the profile via @modal intercepted routes; full page when opened directly)
├── api/auth/[...all]/  Better Auth endpoints
├── api/acesso/        Access log of signed-in use (first visit of the day, IP change), called by AccessPing
├── api/conta/exportar/ Downloads the account data as JSON
├── api/reading-progress/  Saves progress sent by sendBeacon when the reader tab closes
├── api/offline-sync/   Receives progress and bookmark changes made offline and returns the state of the downloaded books
├── offline/            "Livros no aparelho": downloaded books and the offline reader (shown by the service worker without internet)
├── serwist/[path]/     Builds and serves the service worker (/serwist/sw.js) from app/sw.ts
├── sw.ts               Service worker source (precache, runtime caching, offline fallback)
├── api/reading-time/   Receives reading time for the streak (fetch every minute, sendBeacon on close)
├── api/busca/          Catalog search for the add forms (Open Library, AniList, Metron; see lib/search); capas/: the cover of each volume of a series
├── read/[id]/          In-app reader
├── read/actions.ts     Reading progress and bookmark server actions
├── streak/actions.ts   Daily reading goal server action
├── globals.css         Only imports the styles in styles/, one subject per file: theme.css (@theme colors, fonts, shadows and the site themes), base.css, utilities.css (titles, planks, buttons, scrollbars), controls.css (checkboxes, radios, range), bookcase.css (spines and bookcase), animations.css (@keyframes and the classes using them), loading.css (the page-change loading screen, PuddleLoading), reader.css
├── robots.ts           robots.txt: every bot allowed (search and AI); blocks login-only areas and any URL with parameters (Explorar filters, search, pages), except the exact Explorar tab URLs
└── sitemap.ts          sitemap.xml built per request (not at build): home, Explorar and its tabs, terms, privacy, and every work and series from the explore_item_stats view

components/             Reusable UI components (folders in lowercase kebab-case)
├── reader/             In-app reader (see components/reader/README.md): engines/ (webtoon CBZ in vertical scroll), panels/, hooks/
├── offline/            Installable app and offline reading: ServiceWorkerProvider (registers the service worker, syncs the offline queue), download button (book page), /offline list and reader, "Instalar app" menu item
├── reading-session/    Clock, stopwatch and timer shared by the reader and the home widget; SessionToggle opens it from books without a file and the streak card
├── reading-streak/     Reading streak: time tracker, footer button, widgets (streak, year activity, week), goal picker, notice
├── notifications/      Notification bell (real time through the API channel, useNotificationStream; polls the unread count every minute only without it), feed that loads more on scroll, list
├── profile/            Profile: avatar (color + letter; edited in settings), header, numbers and the bio editor
├── settings/           Settings page pieces: section, row, segmented control, username, email and password forms, privacy, reader and library preferences, tutorials, delete account dialog
├── tutorial/           Guided tours: TutorialIntro (once per account, on the first visit: watch the tours or ignore them all), TutorialHost (opens the current page's tour on the first visit, in the main layout and the reader) and TutorialTour (dims the page, highlights the `data-tour` element of each step, Voltar/Próximo/Pular)
├── widgets/            Home and profile widgets (registry.tsx, types.ts: owner + visitor mode), carousel and section builder
│   ├── editor/         Layout editor: home map, widget options panel, catalog with previews, layout edits
│   └── parts/          Shared book pieces: card row, spine shelf, lying stack, featured book, list
├── books/              Book display: poster, spine, bookcase (spines drop onto the plank in sequence; changing a filter, search or sort swaps the batch: the old spines drop away and the new ones drop in like the first load; the chosen book's panel slides; Bookcase + BookcasePanel), status ribbon (SpineRibbonSwap animates when the status changes on screen), progress, actions menu, status badge on covers (StatusBadge), read-only stars (StarRating), quick view frame (QuickViewDialog, also used by the Explorar volume quick view)
│   └── forms/          Book forms: new book (search-first entry, sectioned form, shelf preview), edit (header, tabs, details fields, auto-save hook), log reading, cover and file inputs, catalog search (Open Library, AniList, Metron), shared section and big number input
├── library/            Library pieces: LibraryFrame (every library view: header with title, count and storage together, shelf tabs, open shelf line, filter bar and content), ShelfTabs (All, the types the person has and Series, in the saved order; an open shelf of theirs gets a marked tab at the end) with ShelfActions (open shelf name, description, edit and add books), FilterBar (desktop: search, StatusChips, "Sem séries", sort, "group by shelf" switch and "Selecionar"; mobile: search and the FilterSheet drawer, a portal with status, sort, view tiles and SwitchTile switches, plus ActiveFilterChips), empty state, book page (spines or covers; PagedBookcase pages spines by full rows measured in the browser), PageStepper (pagination after the content, sticky at the bottom), view toggle, storage meter; shelf sections (up/down and collapse arrows on each shelf, saved per account; ShelfArticle collapses at once, animating the height, and slides when reordered), ShelvesInvite (no shelf created yet), SeriesShelfList (the Series tab) and the "group by shelf" switch
│   ├── views/          The library page views, picked by app/(main)/library/page.tsx: ShelvesOverview (All grouped by the person's shelves, or the invite), SeriesShelfView (the Series tab), BooksView (an open shelf, a type, the whole library or All ungrouped); shared.tsx builds what every view repeats (tabs, filter bar, empty state) and fetches the books
│   └── selection/      Bulk selection: LibrarySelectionProvider (selected books and shelves; cleared on page, filter or tab change, Esc leaves), SelectionToggle, SelectableItem (cover view), ShelfSelectCheck (whole shelf), SelectionToolbar (replaces the filter bar: count, select the page, actions, done), SelectionActionBar (mobile, big buttons at the bottom), ActionMenu and useSelectionActions (status, shelf in/out, private/public, delete; always with confirmDialog)
├── chapters/           Chapter mode (manga/webtoon read week by week): chapter marker and the "Publicação" panel of the Reading tab
├── explore/            Explorar page pieces: volume quick view (VolumeQuickLink + VolumeQuickView, same frame as the book quick view), the tabs (ExploreShowcase, ExploreListGrid for "Ver tudo"/search/shelf, ExploreCatalog, ExploreRankings), works/series switch (ExploreViewToggle), series volumes grid, card grid, work page panels (WorkPanel box + ratings, status, reading, followed, shelves, "also read"), community numbers, All works filters (sort, rating, hide mine), "Ir para" section shortcuts, featured carousel (ExploreHero with stacked ExploreHeroSlide slides, crossfaded), showcase row, shelf name chips, work card, readers and rating line, "Quero ler" button, ranking podium and side list, everyone / following switch, type filter and search
├── series/             Volume cover for series grids (VolumeCover) and the paginated grid (SeriesVolumeGrid, library and Explorar), batch form parts (series fields, volume count and ranges, reading point, covers, spine preview, range/reading draft hook, title pieces editor, name of each volume), series picker with the volume slots (new book form and book page), series page: header fields edited in place (name, author, type, total; volumes follow), "from the shelf" dialog (put books you already have into the series, also from an empty slot) and the delete dialog (keep the volumes or delete them too); next volume card (reader at the last page and the Reading tab of a finished volume); cover of each volume (search hook, cover grid for the batch form, "Buscar capas" dialog on the series page)
├── shelves/            Shelf form (name, color, books picked on the spines), delete shelf form, the book page shelf picker and the shelves field of the new book form
├── home/               Home sections (visitor landing and the signed-in home)
│   └── landing/        Visitor home: feature sections with sample previews (shelf, adding a book, reader, streak, widgets, Explore, people)
├── rain-window/        Animated rain window (home hero)
├── layout/             Navbar and footer
├── auth/               Login, sign-up, sign-out, forgot password and new password
├── admin/              Admin controls (storage limit picker, reports tab, review form and the removal tools)
├── legal/              Legal page frame, the terms notice for accounts that have not accepted the current version, and AccessPing (daily access log)
├── reports/            Report form
└── common/             Generic pieces: MotionProvider (reduced motion for every motion animation), AnimatedNumber (number that counts up), SlidingNumber (number that slides on ±1 changes), RevealOnView (sequenced entry held until the block reaches the screen), CollapsibleFilters (filters that can be hidden: Explorar Catálogo and the library status filters), Modal (modal window frame, header, footer, animated close: useModalExit, ModalCancelButton), TabMark (sliding mark of the active tab), dropdownMotion (menus dropping from a button), FormError (form error message), submit/back buttons, scroll reveal, NoSsr, field styles, useLoadMore (load more at the end of a list), page tabs (PageTabs: URL tabs of People, Explorar and the profile follow lists; tabStyles: the shared tab look, also used by the home carousel), BackLink (back link to a fixed page), StatTiles (big number tiles: profile, Explorar work and series pages), SegmentedLinks (two or three URL options in one frame), EmptyNote (empty list box), SelectMenu (the app's dropdown list in place of the native <select>: combobox + listbox, keyboard like a select, hidden input for forms), SettingSwitch (square on/off switch), PuddleLoading (the page-change loading screen of app/(main)/loading.tsx: the letters of "Carregando" dive one by one into a puddle that reflects the word; CSS only, app/styles/loading.css, puddle color `--color-puddle` per theme), confirmDialog (the app's confirmation window in place of the native confirm(): returns a Promise, shown by ConfirmHost in the root layout; ConfirmSubmitButton uses it before submitting a form). Checkboxes and radios use the `check` utilities and range inputs the `range` utility (app/styles/controls.css)

apps/web/lib/
├── swipe.ts                                 Touch swipe gesture (reader and widget carousel)
├── useNow.ts                                Current time hook, one shared 1 s tick (clocks and reading session)
├── auth/
│   ├── client.ts                            Browser auth client
│   ├── signOut.ts                           Sign out from the browser: syncs the offline queue, then clears the downloaded books and the book cache
│   └── session.ts                           Current user helpers (requireApprovedUser, requireAdmin, getViewerId...)
├── books/
│   ├── clientUpload.ts                      Browser upload straight to R2 (presigned URL)
│   ├── fileCover.ts                         Cover from the chosen file in the browser (PDF first page, EPUB declared cover, CBZ first page; CBR from the converted CBZ on upload)
│   ├── cache.ts                             Browser cache of downloaded PDF/CBZ/EPUB files
│   ├── comicCompression.ts                  Browser-side CBZ page compression before upload
│   ├── comicRar.ts                          CBR → CBZ in the browser before upload (switch: CBR_UPLOAD_ENABLED in files.ts)
│   └── comicRarWorker.ts                    Worker that opens the RAR with UnRAR in WebAssembly (node-unrar-js; .wasm in public/vendor/unrar/)
├── offline/
│   ├── db.ts                                IndexedDB: books, files and the queue
│   ├── books.ts                             List, read and remove downloaded books; change notices between tabs
│   ├── download.ts                          Download a book (file and cover) to the device
│   ├── localState.ts                        Local copy of progress and bookmarks; applies the server state after a sync
│   ├── queue.ts                             Queue of changes made offline (listed on /offline) and the sync to /api/offline-sync
│   └── install.ts                           "Instalar app": the browser install prompt and the iPhone steps
└── legal/
    └── request.ts                           Access log pieces used by the /api/acesso route (cookie, request IP, mark); Node only

packages/core/src/
├── common/
│   ├── contracts.ts                         API contract pieces used by all: error body, id params, dates, form fields
│   ├── enums.ts                             The database enums as plain code (for the pure rules, the contracts and the app), checked against Prisma
│   ├── errors.ts                            Rule errors with an HTTP status (NotFoundError, RuleError, StorageLimitError...); the API maps them to responses
│   ├── keys.ts                              Keys that say two people's books are the same work (text normalization, match keys, catalog ids); shared by server and browser
│   ├── siteUrl.ts                           Site address (BETTER_AUTH_URL, no trailing slash): email links, robots.txt, sitemap and metadataBase
│   └── server/
│       ├── cloudinary.ts                    Cloudinary configuration
│       ├── email.ts                         Brevo email (sendEmail, sendEmailLater after the response)
│       ├── enumsMatch.ts                    Compile-time check that common/enums.ts matches the Prisma enums
│       ├── r2.ts                            Cloudflare R2 client (presigned URLs, book file storage)
│       └── runtime.ts                       Background tasks and cache of external calls (catalogs), independent of who runs the core (configureRuntime)
├── theme/
│   └── palette.json                         Dark theme colors, the single source: the app reads it (Tailwind and runtime); the site's theme.css @theme block is checked against it by `npm run lint` (apps/web/scripts/check-palette.mjs)
├── chapters/
│   └── rules.ts                             Chapter mode shared by server and browser (which books, latest chapter estimate, "+N novos", progress by chapter)
├── tutorials/
│   └── rules.ts                             Guided tours (shared): one per part of the app, the page each opens on, its steps (target `data-tour`, title, text) and the ids seen (User.preferences.seenTutorials)
├── widgets/
│   ├── dashboardLayout.ts                   Home widget layout (tabs, widgets, cookie parsing)
│   ├── dashboardLayoutEdits.ts              Pure edits of the Início layout used by the site and app editors (each returns a copy) and the catalog groups
│   ├── types.ts                             What every widget loader receives (owner, their time zone, whether the viewer is the owner)
│   └── widgetNews.ts                        Widgets of the latest update: the home notice (until dismissed, saved in User.preferences) and the "Novo" badge in the catalog
├── home/
│   ├── homeSections.ts                      Home sections (full-width blocks under the widgets: catalog, order, cookie)
│   └── sky.ts                               Rain window sky colors by hour (site and app)
├── legal/
│   ├── info.ts                              Controller, contact email, terms version, minimum age (18), data sources credited in the footer (shared)
│   └── server/
│       ├── accessLog.ts                     Access logs (IP + time of each login, first visit of the day and IP change, kept 6 months: Marco Civil art. 15)
│       └── commands.ts                      Accept the current terms version
├── streak/
│   ├── activityGrid.ts                      "Atividade do ano" grid: week columns, one square per day, stronger the more was read against the goal (site and app)
│   ├── contracts.ts                         API schemas of the streak: summary, days, goal, reading time
│   ├── readingTime.ts                       Reading time counting for the streak, as pure functions (the site keeps it in localStorage, the app on the device)
│   ├── rules.ts                             Reading streak rules and dates (shared by server and browser)
│   ├── session.ts                           Reading session (stopwatch or timer) as pure functions over a state and the time (site and app)
│   └── server/
│       ├── admin.ts                         Reading streak test helpers for the admin "Sequência" tab
│       ├── commands.ts                      Streak use cases: daily goal and the reading time sent every minute by the reader and the Session
│       └── streak.ts                        Reading streak in the database (summary, recording time, goal)
├── books/
│   ├── comicFiles.ts                        CBZ page rules (image types, ordering, unzip)
│   ├── contracts.ts                         API schemas of the book: book and spine, uploads, new book, book page inputs, quick view
│   ├── covers.ts                            Domains a cover may come from (images allowed in next.config.ts and the coverUrl filter)
│   ├── creators.ts                          Several authors in one creator field ("; "-separated) for books, series and works
│   ├── featuredNotes.ts                     "Anotações em destaque": notes picked to show on the profile, in BookNote.featuredPosition order (MAX_FEATURED_NOTES)
│   ├── files.ts                             Book file formats and size limits
│   ├── ids.ts                               Parses the [id] of a URL into a database id (null for anything invalid)
│   ├── labels.ts                            Status/type labels (the status colors are Tailwind classes, so they live in the site: components/books/statusColor.ts), default cover, page count, book page tabs
│   ├── library.ts                           Library listing: sort, view, pagination and filter links
│   ├── notes.ts                             Book note (BookNote) rules, shared by server and browser
│   ├── pages.ts                             Current/total pages from a progress locator ("pág. X de Y" on hover)
│   ├── privacy.ts                           Private books only for the owner: visibleBooks / visibleBooksFor filters for queries that show someone's books to others
│   ├── readUrl.ts                           Link to read a book without a file elsewhere (validation and button label; owner only)
│   ├── spine.ts                             Bookshelf spine look (color: picked or automatic, width, height)
│   ├── progressLabels.ts                    Progress texts of the book widgets (clampProgress, "45% lido · pág. 36 de 186", "faltam ~12 pág.", "há 3 dias"), site and app
│   ├── spineColors.ts                       Spine palette (picked colors and the automatic ones)
│   └── server/
│       ├── noteCommands.ts                  Book page notes (Notes tab): add, edit, delete and feature on the profile; owner only
│       ├── own.ts                           The signed-in user's book (or an error) and the pages to revalidate, for the book actions
│       ├── pendingUploads.ts                Uploads not yet attached to a book: counted in the quota, deleted from R2 after 3 hours
│       ├── quickView.ts                     What the book quick view shows (no notes or shelves for profile visitors)
│       ├── quota.ts                         Per-user storage usage and limit checks (book files plus pending uploads)
│       ├── update.ts                        Book page save in steps: read the form, attach the new cover/file, save and swap files
│       ├── upload.ts                        Cover and book file uploads (server)
│       └── utils.ts                         Book file read URL and id parsing
├── series/
│   ├── batch.ts                             Batch form rules, shared (volume ranges, status bands from "read until" over the volumes you have, batch edit link with only the created volumes: ?volumes=1-3,5-7)
│   ├── contracts.ts                         API schemas of series: the person's series, next volume, batch and edit
│   ├── match.ts                             Linking a book to a series by its title, shared (volume number in the title, likely series)
│   ├── rules.ts                             Series rules shared by server and browser (limits, volume numbers, missing volumes, next volume)
│   ├── titles.ts                            Volume titles, shared (title pattern pieces, each volume's own name)
│   └── server/
│       └── series.ts                        Series page data (volumes in order, progress, next to read), the batch form data and the next volume after a book
├── shelves/
│   ├── contracts.ts                         API schemas of shelves
│   ├── groups.ts                            Shelves view groups (type shelves + own shelves, preview books, "Ver tudo" link)
│   ├── rules.ts                             Shelf rules shared by server and browser (name, description, colors, layout keys and ordering)
│   └── server/
│       ├── commands.ts                      The person's shelves: create, edit, delete, put books on them
│       └── shelves.ts                       User shelves, one shelf, a book's shelves, a shelf's books
├── account/
│   └── server/
│       └── account.ts                       Account data export (JSON) and storage cleanup when the account is deleted
├── preferences/
│   ├── appearance.ts                        Site theme (Settings → Appearance), also kept in a cookie for the first paint
│   ├── contracts.ts                         API schemas of the account preferences
│   ├── epub.ts                              EPUB text appearance (size, font, line height, alignment, margins, pages or scroll, one or two pages)
│   ├── library.ts                           Library preferences: view, sort, group by shelf, shelf order and collapsed shelves, status and "Sem séries"
│   ├── pageLayout.ts                        Page layout of PDF and CBZ (each format keeps its own: fit, pages on screen, reading and direction)
│   ├── parse.ts                             Validation pieces for the preferences: anything from the database or the browser goes through them, invalid values become the default
│   ├── reader.ts                            Reader preferences (theme, footer items, webtoon and image scroll settings)
│   ├── rules.ts                             Account preferences (reader, library view and sort): shape and validation
│   └── server/
│       ├── commands.ts                      Saves preferences to the account (reader, appearance, library, tutorials, dismissed widget news)
│       └── preferences.ts                   Account preferences in the database (User.preferences)
├── profile/
│   ├── avatar.ts                            Profile avatar: 12-color palette, letter, defaults from the account
│   ├── contracts.ts                         API schemas of the profile (avatar)
│   ├── layout.ts                            Profile widgets layout (same shape as the home, stored in the database; no Session widget)
│   ├── rules.ts                             Profile rules shared by server and browser (bio length, username)
│   └── server/
│       ├── commands.ts                      Profile edits: avatar, bio, display name, visibility, username, profile widgets layout
│       └── profile.ts                       Profile by username and the header numbers
├── notifications/
│   ├── contracts.ts                         API schemas of notifications
│   ├── format.ts                            Notification texts ("há 12 min", "Marina, Caio e mais 2")
│   └── server/
│       ├── events.ts                        "Someone's notifications changed" (notificationsChanged, called after creating or reading them); the API listens and sends it through the real-time channel
│       └── notifications.ts                 Notifications: follow notice (one per pair), unread count, mark read (+ 90-day cleanup), grouping by type and day (paged in SQL)
├── reading/
│   ├── contracts.ts                         API schemas of reading: progress, bookmarks, page and chapter log, offline package
│   ├── readerData.ts                        Reader data shapes that also go through the server (progress and bookmarks in the offline sync)
│   ├── readerRules.ts                       Reader rules shared by the site and the app: reading direction, percentage, page locators, spreads, scroll position, edge taps, EPUB table of contents and current chapter
│   ├── epub/                                EPUB pieces shared by the site's reader and the app's WebView: theme and frame, locations (positions) with a pluggable cache, DOMPurify cleanup, epub-ts types
│   └── server/
│       ├── progress.ts                      Reading progress (forward-only), manual log and bookmark validation
│       ├── progressCommands.ts              Reading log on the book page: pages read outside the site and, in chapter mode, the chapter and its release
│       ├── readerCommands.ts                Reader use cases: save progress, bookmarks and the offline book package
│       └── stats.ts                         Numbers for the "year in reading" and "records" widgets (owner's time zone)
├── offline/
│   ├── rules.ts                             /offline path, sync endpoint, queued change format (shared)
│   └── server/
│       └── sync.ts                          Server: validates and applies the queued changes (owner only) and returns the books' state
├── search/
│   ├── contracts.ts                         API schemas of the catalog search
│   ├── rules.ts                             Catalog search shared by server and browser (result shape with the id that links to the Explorar, sources, ISBN check, series name from a volume title)
│   └── server/
│       ├── anilist.ts                       AniList (manga and webtoon series with total volumes; GraphQL, cached a day)
│       ├── metron.ts                        Metron (comic series and issues; needs METRON_API_TOKEN)
│       ├── openLibrary.ts                   Open Library: Portuguese editions first, exact ISBN lookup, Latin author names
│       ├── search.ts                        Picks the source: ISBN → Open Library edition, manga and webtoon → AniList, comic → Metron, else Open Library (falls back to it)
│       └── volumeCovers.ts                  Cover of each volume of a series (Metron issues for comics, Open Library by name and number)
├── works/
│   ├── contracts.ts                         API schemas of Explorar
│   ├── params.ts                            Explorar URL shared by server and browser (tabs, works/series view, Catálogo filters, parse and build links, section anchors)
│   ├── rules.ts                             Explorar list rules shared by server and browser (lists and where they show, item modes, limits and periods, item links and labels)
│   └── server/
│       ├── alsoRead.ts                      "Quem leu também leu" for the work and series pages (works suggest works, series suggest series)
│       ├── community.ts                     Community numbers (reading time this week, finished readings this month)
│       ├── details.ts                       Title, name and author of shared works and series: the most used by the people who have them
│       ├── link.ts                          Links people's books and series to shared works (Work, WorkSeries): catalog id, series volume or title + author + type; admin reconnect
│       ├── lists.ts                         One list query for showcase rows, grids, All works and rankings (item mode: every work, whole series, or both mixed for the Catálogo) (readers, average, weighted rating, trending, wanting, reading; everyone or followed; sort, rating and hide-mine filters), the showcase and the rankings. Everyone's lists read the precomputed `explore_item_stats` view; followed and shelf lists aggregate live
│       ├── prefill.ts                       "Colocar na estante" from the Explorar: work or series data to prefill the add forms (/library/new?explorar=), linked by workId/workSeriesId
│       ├── seriesPage.ts                    Series page data (people count once per series, volumes with readers and ratings, people you follow, "also read")
│       ├── shelves.ts                       People's shelf names grouped by Shelf.nameKey (2+ people): "Por prateleira" grouped in the database, the work page and an opened shelf
│       ├── sql.ts                           SQL pieces for the Explorar queries (item per mode, work/series details, filters, list and Catálogo orders, weighted rating)
│       ├── stats.ts                         Refreshes the `explore_item_stats` materialized view (one at a time, advisory lock; CONCURRENTLY): after link writes, account deletion and admin relink, and on an Explorar visit when older than EXPLORE_STATS_MAX_AGE_MS (5 min)
│       ├── workPage.ts                      Work page data (ratings, statuses, reading now, time to finish, completion, shelves, people you follow, "also read"); series volumes count in their series
│       └── works.ts                         Shared query pieces: the work item type, the "visible book" filter and the viewer's own copy
├── social/
│   ├── activityFormat.ts                    Activity types, keys for likes/comments and "há 3 dias" text (safe for the browser)
│   ├── commentThread.ts                     Pure changes to a loaded conversation (add, remove, count)
│   ├── contracts.ts                         API schemas of the social part: activity, likes, comments, feed, people
│   └── server/
│       ├── activity.ts                      Recent activity (started, finished, series volumes grouped, streak milestones) from existing data, paged by date
│       ├── activityAccess.ts                Who can see an activity (and so like, comment and open its page)
│       ├── activityComments.ts              Comments, replies and comment likes (with their notifications)
│       ├── activityPage.ts                  One activity by key and its books, for /atividade/[key]
│       ├── activitySocial.ts                Activity likes and the social summary of the items (counts, comment previews)
│       ├── commands.ts                      Follow / unfollow (setFollowing; the first follow notifies once)
│       ├── feed.ts                          Activity feed of you and who you follow (public profiles)
│       ├── follow.ts                        Follow / unfollow (free, no approval) and the followers / following lists
│       └── peopleSearch.ts                  People search by name or @username (paged; names that start with the text first)
├── auth/
│   ├── contracts.ts                         API schema of the session (who is signed in)
│   ├── errors.ts                            Better Auth errors translated for the interface (forms and ?error= from links)
│   ├── links.ts                             Login link that returns to a page (shared)
│   ├── rules.ts                             Username and password limits (shared)
│   └── server/
│       ├── auth.ts                          Better Auth configuration (username plugin, approval, rate limit, emails, change email, delete account)
│       └── emails.ts                        Account email texts (reset password, confirm email, access approved, new request)
├── reports/
│   ├── rules.ts                             Report kinds, statuses and limits (shared)
│   └── server/
│       ├── commands.ts                      Reports (/denunciar, open to visitors) and bug reports (/relatar-bug)
│       ├── moderation.ts                    Admin removals from a report (comment, book file, cover, profile reset, suspension)
│       └── reports.ts                       Create a report (rate limited by IP, emails the admin), email the decision to the reporter and count strikes per account
├── admin/
│   └── server/
│       ├── commands.ts                      Admin: approve or reject access requests, users and storage, streak tests, relink works
│       └── moderationCommands.ts            Removal tools of the admin reports tab (each acts on the target and notes it on the report)
├── library/
│   ├── contracts.ts                         API schemas of the library: book and spine listings, bulk actions
│   ├── libraryPage.ts                       The library URL read with the saved choices (resolveLibraryPage: view, sort, status, "Sem séries", open shelf or tab, which view, link params and book filters; shared)
│   └── server/
│       ├── batchCommands.ts                 Batch edit in sequence: skip a volume, replace it with a book from the library, apply catalog covers
│       ├── bookCommands.ts                  Create a book from the form (with series, shelves and Explorar linking) and delete it (with likes, comments and the Explorar numbers)
│       ├── bookEdits.ts                     Book page use cases: save, remove file or cover, privacy, spine color and "Abandonado" (relinks to Explorar)
│       ├── bulkCommands.ts                  Bulk actions on the owner's books and shelves (status, privacy, shelf, delete; up to MAX_BULK_ITEMS)
│       ├── exploreCommands.ts               Explorar shortcuts to the library ("Quero ler" for a work, "+ Série na estante"), linked to the shared work or series
│       ├── library.ts                       Library queries: filters, all books (shelves view) or one page (title sort in JS), and all as spines with only what a spine shows (listLibrarySpines, GET /v1/library/spines: the spines view pages them in the browser)
│       ├── seriesBookCommands.ts            Books and series: list series and candidate books, put books in a series and take them out
│       └── seriesCommands.ts                Series: batch create, edit and delete (with the volumes and Explorar linking)
└── pages/
    ├── contracts.ts                         Page data the app also uses: Início, library context, book page, account summary
    ├── widgetContracts.ts                   Data of each widget (one schema per widget); the widgets route checks each loader against its schema at compile time
    └── server/
        ├── account.ts                       Account page data
        ├── activity.ts                      One activity page (/atividade/[key]) data
        ├── admin.ts                         Admin tabs data
        ├── bookPage.ts                      Book page data (book, shelves, batch navigation, next volume)
        ├── explore.ts                       Explorar data (showcase, catalog, rankings, work and series pages)
        ├── home.ts                          Início data (sections, continue reading, streak)
        ├── library.ts                       Library page context (preferences, shelves, counts)
        ├── newBook.ts                       New book / new series form data (and the Explorar prefill)
        ├── profile.ts                       Profile page data (header, follows, layout)
        ├── reader.ts                        Reader page data
        ├── settings.ts                      Settings page data
        └── widgets/
            └── <widget>.ts                 One loader per widget (activity, agenda, authors, chapters, favorites, feed, ...; same names as the widget ids); index.ts: registry and access (owner, or anyone when the profile is public)

packages/db/prisma/
├── schema.prisma        Database schema
└── migrations/          Database migrations

apps/web/proxy.ts        Redirects to /login when there is no session cookie

apps/web/public/         Static assets

packages/db/generated/
└── prisma/              Generated Prisma Client (imported as @rainbound/db/client and @rainbound/db/enums)
```

The Prisma Client inside `packages/db/generated/prisma` is generated automatically during the build process and is not required to be committed to the repository.

## Design & Prototyping

The interface, layout, and navigation flows were designed and prototyped in Figma before implementation.

Explore the complete prototype:

<p align="center">
  <a href="https://www.figma.com/design/kVktZSQ9hyPnLbTLgkpAA4/Rainbound?node-id=77-667&t=mSs14KiP1G4yguAA-1">
    <img src="https://img.shields.io/badge/View%20Figma%20Prototype-F24E1E?style=for-the-badge&logo=figma&logoColor=white" alt="View Figma Prototype">
  </a>
</p>

## License

Rainbound is licensed under the [GNU Affero General Public License v3.0](../LICENSE) (AGPL-3.0). You can use, study, modify and share it; if you run a modified version as a service for other people, you must make its source code available to them under the same license.

Third-party code keeps its own license, such as the UnRAR WebAssembly build used to open CBR files ([notice](../public/vendor/unrar/NOTICE.md)).
