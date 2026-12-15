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
