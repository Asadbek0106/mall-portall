# Decisions

Every decision someone could question later: a library, database, architecture,
hosting, data format, or an approach tried and rejected. Newest first.
Never edit an old entry: add a new one that supersedes it and say so.

<!--
## YYYY-MM-DD — <the decision, one line>
Why: <the reason, with the number or evidence that settled it>
Rejected: <alternatives and why not>
Revisit when: <the condition that would change it>
-->

## 2026-12-15 — Stage 2 is split: local part now, deploy and on-demand revalidation later
Why: the developer said "deploy hali yo'q" and defined done as working in docker compose. Revalidation needs a Vercel URL and a new Django signal, which cannot be tested without the deploy. Until then pages refresh their data at most every 60 seconds (ISR).
Rejected: finishing all of STAGES.md Stage 2 now (blocked on accounts and deploy).
Revisit when: the developer opens Vercel/Railway/Neon accounts; then add `/api/revalidate`, deploy, and release 0.2.0.

## 2026-12-15 — No i18n library: Next.js `app/[lang]` routes, JSON dictionaries and `proxy.ts`
Why: two languages and about 40 interface strings; the approach is the one in the Next 16 docs (node_modules/next/dist/docs/app/guides/internationalization.md) and adds no dependency. `/` redirects by the browser's first language (ru → /ru, otherwise /uz). TypeScript checks that ru.json has the same keys as uz.json.
Rejected: next-intl (plural rules and formatting helpers we do not need yet, one more dependency to keep up to date with Next 16).
Revisit when: we need plural forms, many more strings, or a third language.

## 2026-12-15 — Store search and filters run in the browser over the full list; filters live in the URL
Why: 21 stores (a real mall maybe 100–300) are a few KB of JSON, so filtering in the browser is instant while typing and needs no backend change. Query, category and floor are kept in `?q=&category=&floor=`, so a filtered list can be shared and the Back button works.
Rejected: a backend search endpoint (a request per keystroke, more code, no benefit at this size).
Revisit when: the store list grows past ~1000 or needs full-text ranking.

## 2026-12-15 — API docs with drf-spectacular (OpenAPI 3, Swagger UI at /api/docs/), closed to the public in production
Why: the developer asked for Swagger and chose drf-spectacular; version 0.30.0 lists Django 5.2 support and generates OpenAPI 3. Swagger UI files come from drf-spectacular-sidecar and are served by our own server (no external CDN). The schema lists every endpoint, so in production only staff logged in at /admin/ can open it; `API_DOCS_PUBLIC=true` opens it on purpose.
Rejected: drf-yasg (OpenAPI 2 only, its last listed Django version is 5.2, no 6.0); public Swagger in production (shows the whole API surface to anyone for no benefit to visitors).
Revisit when: the API gets outside consumers (e.g. the Telegram Mini App); then publish the docs.

## 2026-12-15 — Plain static files storage when DEBUG, WhiteNoise manifest storage in production
Why: the manifest storage needs `collectstatic` to have run; in local development and tests it has not, so Swagger UI failed with "Missing staticfiles manifest entry". The production image runs collectstatic during the build, so production keeps hashed names and long caching.
Rejected: running collectstatic in the dev container on every start (slow, and still breaks tests).
Revisit when: never, unless static files move to a CDN.

## 2026-12-15 — Public API returns both languages in one response ({"uz": ..., "ru": ...})
Why: Next.js builds /uz and /ru pages on the server from the same data; one response per resource keeps caching simple and the API has no language state. Demo data is small (21 stores), so the extra bytes do not matter.
Rejected: language chosen by `?lang=` or `Accept-Language` (two cache entries per URL, easy to mix up languages).
Revisit when: a resource grows large enough that sending both languages slows pages down.

## 2026-12-15 — Store.telegram stores only a username, never a URL; Store.name is not translated
Why: accepting any URL would let anyone with admin access put an arbitrary link on the public site; the frontend builds https://t.me/<username>. Brand names are written the same way in Uzbek and Russian.
Rejected: free-text Telegram link field; translated store names.
Revisit when: stores need other contact links (Instagram, website); add validated fields for them.

## 2026-12-15 — Docker: multi-stage Dockerfiles (dev/prod) for backend and frontend; docker compose only for local development
Why: the developer requires Docker before deploy. The same backend Dockerfile runs locally and on Railway, so "works on my machine" gaps are smaller. Node.js is not installed on the developer's computer, so the frontend runs in a container. Verified locally on 2026-12-15: compose (Postgres 17 + Django dev server) answers /health with 200; the prod stage runs gunicorn on $PORT and serves admin static files via WhiteNoise.
Rejected: letting Railway auto-detect and build without a Dockerfile (less control, local and production differ); running Neon from local development (depends on internet and free-tier compute hours).
Revisit when: Railway's Dockerfile build from a subfolder does not work as expected (to verify at the first deploy), or the frontend moves off Vercel (then the frontend prod stage is used).

## 2026-12-15 — Backend runtime: Python 3.13 and Django 5.2 LTS with pinned versions
Why: Django 5.2 is the long-term support release (security fixes for years) and supports Python 3.10–3.14; Django 6.0 needs Python 3.12+ and is newer, so third-party packages (modeltranslation, DRF) are less likely to have tested it. Python 3.13 instead of the local 3.14 because it has been stable longer. Installed and tested: Django 5.2.20, DRF 3.18.3, psycopg 3.3.10, gunicorn 23.0.0, whitenoise 6.12.0, dj-database-url 3.1.2.
Rejected: Django 6.0 (newer features we do not need for the MVP).
Revisit when: a needed package requires Django 6, or Django 5.2 support ends.

## 2026-12-15 — Map marker: red pin instead of the red dot
Why: the developer asked for a pin. The client's voice message said a red mark ("nuqta bo'lib"), and a red pin keeps that intent (a red mark showing the store's place and floor) while being easier to recognize on a small phone map. Same color token `--marker`; the pin tip sits inside the zone.
Rejected: plain red dot (the client's literal words).
Revisit when: the client sees the demo and prefers a dot.

## 2026-12-15 — Design direction A (warm premium) with a slightly richer palette
Why: the developer chose A; the client asked for a minimal, premium, calm look. The first bronze (#9A7B4F) had contrast 3.6 on its background, below the 4.5 needed for text, so we deepened the cream and bronze (bronze #7E5F2F, 4.85 on the page background). The red map marker stays, because the client described a red dot.
Rejected: B (monochrome, stricter but colder), C (soft teal, friendlier but less "premium").
Revisit when: the client sees the demo and prefers another look; colors live in CSS variables, so a change is cheap.

## 2026-12-15 — Rendering: server-side render with ISR; the browser never calls the backend directly
Why: the store list changes rarely (developer, 2026-12-15), so cached pages are fast and good for SEO and Lighthouse. Next.js fetches from the API on the server, so browsers need no CORS access to Django.
Rejected: client-side fetching on every visit (slower first paint, needs CORS, exposes API traffic).
Revisit when: data must update instantly for visitors; then lower the revalidate time or use on-demand revalidation only (already planned via the Django post_save signal).

## 2026-12-15 — Admin auth: Django login + password for the MVP; 2FA after the client approves
Why: the developer decided; fastest path for the 1–2 week MVP. Login attempts will be rate-limited (AGENTS.md rule).
Rejected: 2FA in the MVP (more work and a paid-server decision pending).
Revisit when: the client approves the MVP and moves to a paid server (developer, 2026-12-15); add 2FA (django-otp, to verify) then.

## 2026-12-15 — Demo data: 3 floors (~24 invented stores), floor switching is part of the demo
Why: the developer wants to show moving between floors; this replaces the earlier 2-floor assumption. The TZ suggests a 1-floor pilot, but the demo must prove the multi-floor map.
Rejected: 1-floor prototype (cannot show floor switching); 2 floors (smaller than the developer's goal).
Revisit when: the real floor plans arrive (OPEN_QUESTIONS #1).

## 2026-12-15 — Monorepo (backend/ and frontend/), five stages from 0.1.0 to 1.0.0
Why: one repository keeps docs, history and the developer's journal together; Vercel and Railway can each deploy from a subfolder (to verify at deploy). Stage order puts the deploy first, because it is the riskiest part, and the map before promotions, because the map is the riskiest feature.
Rejected: two repositories (harder to keep docs and versions in sync).
Revisit when: the client takes ownership of the code and wants separate repositories.

## 2026-12-15 — Backend: Django + Django REST Framework (DRF)
Why: the developer knows DRF well (stated reason); Django admin gives the admin panel and change log the TZ requires without writing one; django-modeltranslation covers uz/ru content fields (RESEARCH.md section 3). Works behind the Next.js frontend as a JSON API.
Rejected: FastAPI (no built-in admin; we would write or integrate one: more work for a 1–2 week deadline).
Revisit when: the API needs heavy async or real-time features, or the admin cannot meet the tenant-cabinet needs in stage 2.

## 2026-12-15 — Frontend: Next.js; deploy: Vercel (frontend), Railway (backend), Neon (database)
Why: the developer decided (developer's instruction overrides my Phase 2 recommendation of a Django monolith). Matches the client's TZ suggestion (Next.js/React, PostgreSQL) and gives SSR for SEO. Neon free Postgres has no expiry (1 GB, checked 2026-12-15).
Rejected: Django monolith with server-rendered templates (my recommendation: one project, admin built in, fewer moving parts); Render (free Postgres expires in 30 days, free web sleeps).
Revisit when: the 1–2 week deadline is at risk (two deployed projects cost more setup), or Vercel Hobby / Railway free limits block the client demo (see OPEN_QUESTIONS #19, #20).
Consequences to plan in Phase 3: two codebases (Next.js + Python API), CORS and API contract, uz/ru routing in Next.js, admin panel still needs a place (Django admin on the Python side, if Django is chosen), map SVG now lives in React.

## 2026-12-15 — Both languages (Uzbek Latin and Russian) are Must in the MVP
Why: the developer confirmed it is a client requirement (TZ section "Tillar"); adding a second language later is costly because every text field needs two values from the start.
Rejected: Russian as "Should" (my first assumption, because of the 1–2 week deadline).
Revisit when: the deadline is at risk; then cut other items first (PRD section 12), not the language.

## 2026-12-15 — MVP scope: site, map, catalog, promotions, admin; Telegram bot, Mini App, tenant cabinet later
Why: the developer chose it; the assignment deadline is 1–2 weeks while the client's TZ estimates 8–13 weeks for a contractor.
Rejected: building the full TZ (bot, Mini App, 4 roles, 2FA, analytics) now: does not fit the deadline.
Revisit when: the MVP is shipped, or the client confirms that the bot is the top priority (OPEN_QUESTIONS #8).

## 2026-12-15 — Pricing rule: stores set their own prices; new products need admin approval
Why: stated by the developer from the client's idea of stores updating their own goods. Prices change often, so approval would slow stores down; new products affect what the public sees, so admin approves them.
Rejected: admin approval for every price change (slow); no approval for new products (risk of wrong content).
Revisit when: the client answers who is responsible for wrong prices (OPEN_QUESTIONS #9).

## 2026-12-15 — Demo mall name "Asadbek" with invented data
Why: the real mall name is removed from inputs; no floor plans, store list or photos are given.
Rejected: waiting for real data (blocks the work).
Revisit when: the client provides real plans and store list (OPEN_QUESTIONS #1, #2).
