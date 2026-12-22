## Now
Phase 5 (Ship) started 2026-12-21 on 1.9.0; Phase 4 leftovers stay in Open. Hosting: Vercel + Railway + Neon (decision 2026-12-15).
Live: www.mallportal.uz, admin.mallportal.uz, api.mallportal.uz (developer, 2026-12-22). Now: Telegram Mini App in production.
Next: bot variables on Railway (bot is off: webhook 404), SITE_URL=https://www.mallportal.uz on Railway and Vercel, set_bot_webhook, test in Telegram (docs/DEPLOY.md).

## Open
- [ ] Railway: TELEGRAM_BOT_TOKEN, TELEGRAM_WEBHOOK_SECRET, SITE_URL=https://www.mallportal.uz; then set_bot_webhook https://api.mallportal.uz
- [ ] Vercel (frontend): SITE_URL=https://www.mallportal.uz (sitemap and robots still show mall-portall.vercel.app)
- [ ] Test the Mini App in Telegram on Android, iOS and Desktop (Stage 7)
- [ ] Railway: set APP_VERSION=1.9.0 (/health shows "dev")
- [ ] Railway: volume at /app/media + MEDIA_ROOT, SERVE_MEDIA=true, RAILWAY_RUN_UID=0
- [ ] Railway: decide API_DOCS_PUBLIC (docs are public now)
- [ ] Railway: first superadmin via railway ssh + createsuperuser, 2FA
- [ ] Developer: run the M1 user test with 3–5 people (protocol and empty table in docs/PRD.md) and write the results
- [ ] Developer: screen reader pass with NVDA (Windows) or TalkBack (Android) on the 5 public pages; write what was hard
- [ ] Stakeholder: privacy policy and consent text (OPEN_QUESTIONS #51); the place for it is ready
- [ ] Developer: answer OPEN_QUESTIONS #40 (2FA), #42 (analyst sees history?); stakeholder: #41 (report delivery), #43 (tenant renames/deletes products)
- [ ] Security review: login now tells whether a login exists (developer's override 2026-12-19) — decide before deploy
- [ ] Deploy blocker: uploaded files (/media/) are not served with DEBUG=false; decide storage (OPEN_QUESTIONS #46, R2 or Railway volume) and serve it
- [ ] Deploy blocker: hosting accounts and choice: Vercel Hobby commercial use unconfirmed (read the ToS, OPEN_QUESTIONS #19); Railway plan (#20); domain owner (#15)
- [ ] After deploy: check X-Forwarded-For / REMOTE_ADDR on Railway and set NUM_PROXIES so the login limit sees the visitor, not Vercel (docs/DEPLOY.md step 4)
- [ ] After deploy: raise HSTS_SECONDS to 31536000 once the live site works over https
- [ ] Developer: first login of a new staff member (OPEN_QUESTIONS #52); tenants log in to /admin/ with a password only (#40, #47)
- [ ] Stage 14 rest: design critique from screenshots, contrast measurement, error/empty/long text states in the panel
- [ ] Stage 15 rest: testing-strategy note; component tests for the panel (vitest has 72 lib tests, no component tests)
- [ ] 3D demo: check Lighthouse mobile on /uz/3d and other pages after deploy; test inside a real Telegram Mini App (OPEN_QUESTIONS #29)
- [ ] 3D demo: measure fps of the enriched scene on a real mid-range phone; tune the medium tier if under 30 fps
- [ ] Stakeholder: status names and whether the 3D concept is wanted (OPEN_QUESTIONS #28, #30)
- [ ] Developer: confirm the 4 buildings are 4 blocks of one building as in the reference image (OPEN_QUESTIONS #31)
- [ ] Stakeholder: real photos, drone video and real floor plans (OPEN_QUESTIONS #26, #27)
- [ ] Lighthouse mobile Performance check (PRD M4, target >= 80) after deploy
- [ ] Stage 2: Vercel deploy, check revalidation on the live site, release 0.2.0
- [ ] Stakeholder: should search match Cyrillic spelling of Uzbek names (OPEN_QUESTIONS #25)?
- [ ] Give the deadline date (OPEN_QUESTIONS #22)
- [ ] Stage 1: create a Neon project and a Railway service (developer's accounts), deploy backend, check /health
- [ ] Stage 1: release 0.1.0 (VERSION, CHANGELOG, tag) after the deploy works
- [ ] Manually check RESEARCH.md section 6 items before Phase 5

## Phases
- [ ] 5. Ship: live URL, docs/DEPLOY.md with rollback steps
- [ ] 6. Reflect: PORTFOLIO.md, ai-log/PROGRESS.md

## Done
- [x] Site, admin panel and backend live on mallportal.uz domains (developer, 2026-12-22)
- [x] Phase 4. Build: stages 1–15 built locally; leftovers listed in Open (developer closed it 2026-12-21) (1.9.0)
- [x] Independent security review findings fixed: Basic auth, /admin/ SVG plan, shared rate-limit cache, recovery codes need the password, XLSX column bound, Mini App limit, HSTS/HTTPS redirect, security headers (1.9.0)
- [x] Panel at 375/768 px: no horizontal scroll, all controls named; phone top bar no longer sticky (1.9.0)
- [x] Admin: My account page (own password, new recovery codes) (1.8.0)
- [x] Admin: DEMO label for seed_demo data (PRD A9) (1.8.0)
- [x] Admin: password rule errors in uz/ru (1.8.0)
- [x] Mobile Lighthouse of the production build measured locally; accessibility tree and keyboard checked (1.8.0)
- [x] Login says why it failed (uz/ru), database/server errors shown as such (1.7.1)
- [x] Theme script console error after switching the panel language (1.7.1)
- [x] Fix: Django /admin/ needs a two-factor code for superadmins and refuses panel roles (1.7.0)
- [x] Releases: CHANGELOG 0.1.0–1.7.0 from git history, VERSION 1.7.0 (1.7.0)
- [x] Public site shows uploaded store photos, floor plans, banners, about text and video (1.7.0)
- [x] Admin: categories page (1.7.0)
- [x] Analytics: page views from the site and Mini App (1.7.0)
- [x] Store import from CSV/Excel with a check step (1.7.0)
- [x] JSON-LD: ShoppingCenter on home, Store on store pages (1.7.0)
- [x] Privacy policy fields and page (text from the stakeholder) (1.7.0)
- [x] README admin section with screenshots, admin/README.md guide (1.7.0)
- [x] Fork the template (0.0.0)
- [x] Phase 1 brainstorm: notes, open questions, PRD v0.3 (0.0.0)
- [x] Phase 2 research: docs/RESEARCH.md, stack decision (0.0.0)
- [x] Phase 3 planning: ARCHITECTURE, STAGES, decisions, README, design A (0.0.0)
- [x] Docker: backend and frontend Dockerfiles (dev/prod), docker-compose for local dev (0.0.0)
