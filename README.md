<h1 align="center">Rainbound</h1>

<p align="center">
  <strong>Your shelf, your reader and your reading days, in one calm place.</strong>
</p>

<p align="center">
  Organize books, comics and manga, read them right in the browser, keep a daily reading streak<br>
  and see what everyone else is reading.
</p>

<p align="center">
  <a href="https://rainbound.vercel.app"><strong>Live app</strong></a>
  &nbsp;·&nbsp;
  <a href="docs/TECHNICAL.md"><strong>Technical docs</strong></a>
  &nbsp;·&nbsp;
  <a href="https://www.figma.com/design/kVktZSQ9hyPnLbTLgkpAA4/Rainbound?node-id=77-667&t=mSs14KiP1G4yguAA-1"><strong>Figma prototype</strong></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js_16-000000?style=flat-square&logo=nextdotjs&logoColor=white" alt="Next.js 16">
  <img src="https://img.shields.io/badge/React_19-20232A?style=flat-square&logo=react&logoColor=61DAFB" alt="React 19">
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/Tailwind_CSS_4-0F172A?style=flat-square&logo=tailwindcss&logoColor=38BDF8" alt="Tailwind CSS 4">
  <img src="https://img.shields.io/badge/Prisma_7-2D3748?style=flat-square&logo=prisma&logoColor=white" alt="Prisma 7">
  <img src="https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL">
</p>

<p align="center">
  <img src="docs/images/hero.png" alt="Rainbound home: the rain window, the reading streak and the widgets" width="100%">
</p>

## What is Rainbound?

Rainbound is a full-stack reading app I designed and built from scratch. It started as a simple book list and grew into a place to **keep** your library, **read** it, **build a habit** around it and **share** it with the people you read with.

It is invite-based: anyone can ask for access, and each account is approved by hand.

---

## Features

### 📚 A shelf that looks like a shelf

Every book gets a **spine** with its own color and width, and a ribbon that tells its status: want to read, reading, read or abandoned. Prefer covers? Switch with one tap.

- Your own **shelves**, with name and color, and a book can be on several of them
- **Series** with volumes, plus manga and webtoons tracked **by chapter**, with a heads-up when new chapters are out
- Books you read elsewhere (paper, Kindle) with pages logged by hand, and a link to where you read them
- Up to 200 MB per file, with your storage always in sight

<p align="center"><img src="docs/images/shelf.png" alt="Library in spine view with status ribbons" width="100%"></p>

### 🔎 Add a book in seconds

Type the title and pick a result: **Open Library** for books, **AniList** for manga and **Metron** for comics. Title, authors, pages and cover are filled in for you.

- Attach the file, and if there is no cover, **the first page becomes the cover** (PDF, EPUB, CBZ and CBR)
- Several authors per book
- A whole series of volumes added at once, then completed one by one

<p align="center"><img src="docs/images/add-book.png" alt="Adding a book from the catalog search" width="100%"></p>

### 📖 Read right in the browser

EPUB, PDF and comics (CBZ and CBR) open in the browser, with nothing to install. Where you stopped follows you from the computer to the phone.

- Night, Sepia and Light themes, and adjustable text size
- Named bookmarks
- Clock, stopwatch and timer in the footer
- When a series volume ends, the next one is one tap away

<p align="center"><img src="docs/images/reader.png" alt="The in-browser reader" width="100%"></p>

### 💧 A little every day

Pick a goal in minutes. Every day you reach it adds a drop to your **streak**, and the whole year is drawn day by day. Reading time comes from the reader or from a **reading session** timer, so books read on paper count too.

<p align="center"><img src="docs/images/streak.png" alt="Reading streak with the week and the year" width="100%"></p>

### 🧩 A home that is yours

The home page is built from **widgets** you choose and arrange in tabs: what you are reading, your queue, the session timer, the year in numbers, almost-finished books and more. Book widgets can show covers or spines.

- Different arrangements on each device
- Site themes: Dark, Midnight, Light or Automatic

<p align="center"><img src="docs/images/home.png" alt="Home widgets editor" width="100%"></p>

### 🌍 Explore what everyone is reading

The same book added by different people becomes **one shared work**. Explore shows the top rated, what is trending this month and "people who read this also read", for single works or whole series.

- Rankings for everyone or only for the people you follow
- A catalog with filters for works or series, minimum rating and order
- "Want to read" in one tap, series included

<p align="center"><img src="docs/images/explore.png" alt="Explore showcase and rankings" width="100%"></p>

### 💬 Read together, at your own pace

Follow the people you read with and see what they started and finished. **Like, comment and reply** on each activity: every one has its own page with the whole conversation, and notifications take you straight there.

- A profile with the shelf and the widgets you choose
- Private profile, or private books one by one
- Download all your data whenever you want

<p align="center"><img src="docs/images/social.png" alt="An activity page with likes, comments and replies" width="100%"></p>

### 📱 Made for the phone too

<p align="center">
  <img src="docs/images/mobile-shelf.png" alt="Shelf on the phone" width="30%">
  &nbsp;
  <img src="docs/images/mobile-reader.png" alt="Reader on the phone" width="30%">
  &nbsp;
  <img src="docs/images/mobile-explore.png" alt="Explore on the phone" width="30%">
</p>

---

## Under the hood

A few decisions I am proud of (details in the [technical docs](docs/TECHNICAL.md)):

- **Files never go through the server.** The browser uploads books straight to Cloudflare R2 with presigned URLs; server actions only verify them. Comics are compressed in the browser first, and CBR files are converted to CBZ with UnRAR in WebAssembly.
- **One shared catalog from everyone's shelves.** Books are linked to shared works by catalog id, series volume or a normalized title + author key, so rankings compare like with like without anyone typing the same thing.
- **Rankings computed in SQL**, with a Bayesian weighted rating so a single five-star review does not top the list.
- **Privacy by default in every query**: private books and private profiles never leak into Explore, activity or anyone else's view.
- **Streaks in your own time zone**, counted from real reading time in the reader or a session timer.
- **Server Components and Server Actions** across the app, with authentication (Better Auth) and approval checks on every page and action.

## Tech stack

| Area | Tools |
| --- | --- |
| App | Next.js 16 (App Router, Server Components, Server Actions), React 19, TypeScript |
| Styling | Tailwind CSS 4, Motion, Lucide icons |
| Data | PostgreSQL 16, Prisma 7 (Supabase in production) |
| Auth | Better Auth, with manual account approval |
| Files | Cloudflare R2 (books), Cloudinary (covers) |
| Reading | react-pdf, epub-ts, fflate, node-unrar-js |
| Email | Brevo |
| Infra | Docker Compose (local), Vercel (production) |

## Running locally

You need Docker and a `.env` based on `.env.example`.

```bash
docker compose up --build
```

The app runs at `http://localhost:3000`. Database commands, environment variables and deployment are covered in the [technical docs](docs/TECHNICAL.md#running-locally).

## License

Rainbound is licensed under the [GNU Affero General Public License v3.0](LICENSE) (AGPL-3.0). You can use, study, modify and share it; if you run a modified version as a service for other people, you must make its source code available to them under the same license.

Third-party code keeps its own license, such as the UnRAR WebAssembly build used to open CBR files ([notice](public/vendor/unrar/NOTICE.md)).
