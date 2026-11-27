# Vidambu Compass

**Know your direction. Follow your plan. Prove your progress.**

A mentorship operating system for Kenyan academic mentor, strategist, author and motivational speaker **Sam Vidambu**. It turns a student's goal into a measurable 12-week transformation through one continuous pipeline:

**Clarity Assessment → Student Blueprint → 12-week Ascension Path → Daily Three → Growth Story**

The product is deliberately **not** a speaker website, blog or generic course marketplace. Every action traces through the mentorship graph:

**Goal → Habit → Daily Action → Evidence → Mentor Feedback → Next Step**

---

## Live deployment

Production site: <https://vidambu-compass.vercel.app> (Vercel, account `pefrika-dev`).
Source: <https://github.com/Pefrika-dev/vidambu-compass>.

The site is static: `vercel.json` pins the output directory to the project root because there is no build step. Redeploy with `vercel deploy --prod --yes --project vidambu-compass --create-if-missing --verify`.

A 3-person, 5-minute comprehension check is in [`usability-test.md`](usability-test.md).

## Run locally

Requires Node.js 20 or newer. No dependencies or build step.

```powershell
cd "C:\Users\Administrator\Desktop\Vidambu Compass"
npm run dev
```

Open <http://localhost:4173>.

Run the automated tests:

```powershell
npm test
```

All state is stored in the browser's `localStorage`. No account, server or payment credentials are needed. Data can be exported or deleted from **Profile → Privacy**.

---

## What works in this build

| Area | Implemented |
| --- | --- |
| About Sam | Approved biography: leadership roles, school/home, exam and holiday programs, verified online channels (YouTube, TikTok, Facebook; official site currently unavailable), email and direct phone/WhatsApp booking details. Rendered from the same content bundle used by Ask Sam. |
| Student Compass | A daily study hub with searchable subject strategy guides, the Retention Constitution breakdown, a printable KCSE/CBE target planner and a categorised short-video feed linked to Sam's real channels. Guides are labelled as Compass starters, not verbatim transcripts. |
| Parent & principal portal | Leadership/KESSHA track record from the approved biography, dedicated CBE and transition guidance, and an impact dashboard that stays empty until an administrator publishes sourced figures and consented stories. |
| Booking flow | Three-step request (category → county/dates → contact) with a formatted WhatsApp handoff to 0743 480 435 or 0780 482 552. No date is reserved and no payment is taken. |
| Storefront | Admin-managed book/material catalog with quantity selection and a WhatsApp enquiry message. Empty by default until real titles and prices are published. |
| Clarity Assessment | 7-minute, five-section wizard with validation and a clearly labelled self-reported baseline (1–5 → 0–100). Never framed as a diagnosis. |
| Student Blueprint | Strengths, obstacles, three priority areas, baseline score and a recommended path. |
| 12-week Ascension Path | Generated from the approved curriculum; weekly theme, three actions, reflection prompt, resource and default mentor check-in weeks (4, 8, 12). |
| Daily Three | Current week's pending actions, completion tracking, weekly reflection with difficulty rating, and evidence notes/files under 700 KB. |
| Adaptation | Missed actions in earlier weeks trigger a catch-up step. Hard self-rated weeks and overwhelm language lower the next step's scope. Mentor feedback can add a depth action or remove one from the following cycle. |
| Growth Story | Private timeline of actions, reflections, evidence and mentor feedback, weekly record table, evidence gallery and text download. |
| Ask Sam | Retrieval-only AI guide over approved sources, with citations, fixed crisis responses, fallback to resources/human mentor, and journal context only with explicit consent. It states that it is not Sam. |
| Circles | Five moderated circles with weekly prompts, challenges, private notes and no rankings. Notes are included in export and deletion. |
| Events | Upcoming sessions, local booking history, real `.ics` calendar downloads. M-Pesa is explicitly **not configured** and no payment is simulated. |
| Parent view | Consent-gated summary: progress, completed weeks, session record and mentor-approved feedback only. Journals, circle notes, unshared reflections and raw evidence are never shown. |
| Mentor desk | Reviews submitted evidence, sees only explicitly shared reflections, and leaves structured feedback that changes the next cycle. |
| Admin | Edits resources, cohorts, approved AI sources, impact figures/consented stories, curated video clips and the storefront without code changes using a local override layer; view-only events, mentors, bookings and local analytics. |
| Privacy | Role-aware navigation, local accounts labelled as demo, export/deletion, consent controls, no advertising and no sale of data. |

### Pages

Core: `index.html`, `about.html`, `method.html`, `auth.html`, `assessment.html`, `dashboard.html`, `daily.html`, `program.html`, `story.html`, `resources.html`, `ask.html`, `circles.html`, `events.html`, `profile.html`, `parent.html`, `mentor.html`, `admin.html`.

Student Compass: `study-hub.html`, `guides.html`, `retention.html`, `planner.html`, `videos.html`.

Parents, schools and conversions: `portal.html`, `cbe.html`, `booking.html`, `store.html`.

---

## Architecture

```text
content/compass-content.json   single source of approved biography, curriculum, resources,
                               study guides, retention habits, grade bands, verified clips,
                               impact schema, storefront, booking config, circles, events,
                               AI sources, mentors and cohorts
js/compass/scoring.js          pure blueprint + baseline scoring
js/compass/plan.js             pure 12-week plan, Daily Three, missed actions and adaptation
js/compass/assistant.js        pure retrieval, crisis detection and citations
js/compass/planner.js          pure target gap, subject priority and weekly hour allocation
js/compass/messaging.js        pure booking/order message formatting and wa.me URLs
js/compass/store.js            localStorage store with a Supabase-shaped data model
js/compass/content.js          content loader + admin override layer
js/compass/app.js              shared chrome, guards, data actions, export helpers
css/compass.css                ink / ivory / gold design system
server.mjs                     zero-dependency static dev server
tests/*.test.mjs               Node test runner coverage for critical logic
```

Pure logic modules contain no DOM or storage calls, so the assessment, planning and assistant rules are testable in isolation. The store abstraction is the swap point for a future Supabase implementation.

Content changes made in Admin are stored as an override layer in `localStorage`; the shipped JSON remains the fallback. Reset from **Admin → Reset content edits** or **Profile → Reset content edits**.

### Design and accessibility

Deep ink/navy, warm ivory, restrained gold accents and one calm teal accent. Editorial serif headings, generous spacing, no gradients, glassmorphism, fabricated testimonials or unverifiable outcome claims. Skip link, visible focus states, semantic form labels, keyboard-operable controls, reduced-motion support and mobile-first layouts for mid-range phones. Web fonts degrade to system serif/sans fonts offline.

---

## Honest build boundary

This is a functional local MVP, not a deployed multi-user product. The following are **not connected** and are never faked:

- Supabase Auth, Postgres, storage buckets, row-level security and server-side protected routes.
- Server-side vector search and an audited AI API. Ask Sam currently retrieves over a small approved JSON library.
- M-Pesa / payment provider credentials and callbacks. The payment button stays disabled.
- Email, SMS and real calendar invitations (`.ics` downloads do work).
- Hosted file storage. Evidence attachments are kept in this browser only, under a 700 KB demo limit.
- A live safeguarding reporting service. Crisis messages receive a fixed safety response pointing to human help.

Production deployment requires the Supabase-backed store, RLS policies for Student / Parent / Mentor / Admin roles, private storage, a vetted vector index, and a configured payment provider before those surfaces are enabled.

---

## Definition of done status

- ✅ Register → assessment → personalized blueprint and plan.
- ✅ Complete actions and evidence → progress updates and Growth Story.
- ✅ Mentor reviews and structured feedback → adjusted next cycle.
- ✅ Admin publishes resources and manages cohorts without code changes.
- ✅ Assistant answers only from approved sources, with citations and honest fallback.
- ✅ Core flows work on mobile and desktop widths.
- ✅ Auth guards, validation and error states in the local demo.
- ✅ Automated tests for scoring, planning, adaptation, assistant safety, revision planning and WhatsApp handoff formatting (36 passing).
- ✅ Production build/readiness: no build step is required; `npm test` and static serving succeed.
- ⏳ Remaining integrations are the production services listed above, reported honestly rather than simulated.
