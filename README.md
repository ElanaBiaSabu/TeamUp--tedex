# TeamUp

TeamUp is a campus teammate finder for college students forming teams for SIH, GSSoC, club builds, course projects, and TEDx events. Instead of relying on noisy group chats, it ranks potential teammates by complementary skills, learning goals, verified peer endorsements, and shared weekly free hours.

> **Prototype note:** TeamUp runs entirely client-side with `localStorage` persistence and no backend server. The 12 pre-loaded student profiles are clearly labeled **Sample**, sample GitHub repository URLs are labeled as sample references (not live links), sample demos use interactive timestamped walkthrough previews, and campus email verification is a client-side domain check (`.edu`, `.ac.in`, `.edu.in`, `.ac.uk`) for demonstration.

## Features

- **Student Profile & Campus Verification**: Edit your name, year, branch, bio, contact details, skills with proficiency levels (`Beginner`, `Intermediate`, `Advanced`), learning goals, an interactive Monday–Saturday free-slot grid (`Morning`, `Afternoon`, `Evening`), and an `Open to teams` toggle. Includes a campus email verification flow for endorsement eligibility.
- **Skill Proofs with Demo Videos & GitHub Repos**: Add and view project proofs with:
  - Embedded **YouTube** (`youtube-nocookie.com`) and **Vimeo** demo videos
  - Direct **MP4 / WebM / OGG** video URLs or short local video clip uploads (up to 1.5 MB for `localStorage`)
  - Interactive timestamped **step-by-step walkthrough previews** for sample profiles
  - Tech stack summaries and safe **GitHub repository** links (validated `http:`/`https:` URLs)
  - Accessible modal navigation with keyboard shortcuts (`Escape`, `ArrowLeft`, `ArrowRight`)
- **Certificates Viewer**: Upload and preview certificate images or PDF attachments with credential IDs, issuers, years, and covered skills.
- **Verified Peer Endorsements**: Endorsements are gated so they can only be given when the user has a verified campus email **and** shares an accepted project team with the teammate. Every endorsement displays its verified badge, verifier role, source project, and date across Matches, Beginners, Team, and Profile views.
- **Project Needs Management**: Create, edit inline, switch between, and delete project needs with event tags (`SIH`, `GSSoC`, `Course project`, `Club build`, `TEDx event`), required skills, target team size, preferred meeting slots, and a `Beginner friendly` toggle.
- **Ranked Matches (out of 100)**:
  - **50% Skill Fit**: Required skills weighted by proficiency (`Advanced` `1.0`, `Intermediate` `0.85`, `Beginner` `0.65`). When `Beginner friendly` is enabled, students who want to learn a missing required skill receive partial credit (`0.45`).
  - **30% Shared Free Hours**: Overlap between a student's free slots and the project's preferred slots (or creator's free slots if none are set).
  - **20% Verified Endorsements**: Scales peer endorsements up to a cap of 10.
  - Filter by missing team skills, filter by specific skill, sort by overall score / skill fit / schedule / endorsements, view compact 50/30/20 stacked score bars, and see `Fills gap` indicators.
- **Privacy-Gated Request Flow**: `Send request` → `Requested` → `Simulate accept` → `Accepted`. Contact details stay hidden until a request is accepted, and requests respect the project's team size cap.
- **Team View & Coordination**: Shows accepted members, per-skill coverage owners with clickable missing-skill links jumping into filtered Matches, a `Team full, group created` confirmation when capacity is reached, an interactive weekly common free-time heatmap highlighting the best meeting slot, one-click **Copy Summary** (with clipboard fallback), and **`.ics` calendar invite download**.
- **Beginner Practice Pods & Campus Mentors**: Curated 3-week starter projects with expandable roadmaps, peer practice pods matched by shared learning goals and study slots, and campus mentor cards with skill proofs, certificates, and verified endorsement notes. Launch pods directly into Team view (deduplicated per starter project).
- **Theme, Persistence & Legal Pages**: Light and dark mode with a rose-paper editorial aesthetic, `localStorage` persistence with quota-failure warnings, reset option, and `Privacy Policy` and `Terms and Conditions` pages.

## Tech Stack

- **Framework**: React 19 + TypeScript
- **Build Tool**: Vite 8
- **Styling**: Tailwind CSS v4
- **Icons**: Lucide React
- **Storage**: Browser `localStorage` (client-side prototype)

## Running Locally

```bash
npm install
npm run dev
```

The dev server starts at `http://localhost:3000`.

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server on port 3000 |
| `npm run lint` | Run TypeScript type checking (`tsc --noEmit`) |
| `npm run build` | Build the production bundle into `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run clean` | Remove build artifacts (`dist/` and `server.js`) |

## Project Structure

```text
src/
├── components/
│   ├── BrandVisuals.tsx        # Event logos, monograms, spot illustrations
│   ├── CertificateModal.tsx    # Accessible certificate image/PDF viewer
│   ├── EndorsementModal.tsx    # Verified teammate endorsement composer
│   ├── Footer.tsx              # Navigation and legal links
│   ├── FreeSlotGrid.tsx        # Mon–Sat Morning/Afternoon/Evening selector
│   ├── Header.tsx              # Navigation bar and light/dark theme toggle
│   ├── RoseBackground.tsx      # Ambient layered background
│   └── SkillProofModal.tsx     # Demo video, walkthrough, and GitHub repo modal
├── data/
│   └── sampleData.ts           # 12 sample students, starter projects, defaults
├── pages/
│   ├── BeginnersPage.tsx       # Practice pods, starter projects, mentors
│   ├── HomePage.tsx            # Overview and live top-match preview
│   ├── LegalPages.tsx          # Privacy Policy and Terms & Conditions
│   ├── MatchesPage.tsx         # Ranked matches, filters, proofs, endorsements
│   ├── PostNeedPage.tsx        # Create, edit, and delete project needs
│   ├── ProfilePage.tsx         # Skills, campus verification, proofs, certs
│   └── TeamPage.tsx            # Team coverage, heatmap, summary & .ics export
├── utils/
│   ├── matching.ts             # 50/30/20 scoring, pod/mentor ranking, team analysis
│   ├── roseMotion.ts           # Scroll/motion helpers
│   ├── storage.ts              # Safe localStorage & theme helpers
│   └── urlSafety.ts            # URL sanitization, video embed parsing, email check
├── App.tsx                     # State management, routing, persistence
├── main.tsx                    # Entry point
└── types.ts                    # TypeScript interfaces
```

## Deploying to Vercel

1. Push this repository to GitHub.
2. Import the repository in [Vercel](https://vercel.com).
3. Framework preset: **Vite** (`npm run build`, output directory `dist`). `vercel.json` is already included for client-side routing.
4. To connect a custom domain, open **Project Settings → Domains**, add your domain, and update the DNS records at your registrar.

## Deploying to GitHub Pages

1. If deploying to a project subpath (`https://<username>.github.io/<repo>/`), set `base: '/<repo>/'` in `vite.config.ts` (if using a custom domain at root, keep `base: '/'`).
2. Run `npm run build` and publish the `dist/` directory via GitHub Actions (`actions/deploy-pages`) or `gh-pages`.
3. To connect a custom domain, add a `public/CNAME` file containing your domain name and configure your registrar's `CNAME` or `A` records under **Repository Settings → Pages**.
