## Now
Phase 5 (Ship): 1.11.0 is live. 1.12.0 (price notices) and 1.13.0 (the bot tells the tenant about the decision) are ready locally, not pushed.
Next: push main and tag v1.13.0 (pre-deploy migrate adds one table), then approve and reject one request in real Telegram.
Also after the deploy: check that the picture of promotion 7 still opens (Railway volume).

## Open
- [ ] Push 1.13.0 (main and tags) and set Railway APP_VERSION=1.13.0
- [ ] After the deploy: approve one request and reject one, both messages must arrive in real Telegram
- [ ] Check for old tenant logins in production (/admin/ → Users, column "Ijarachi doʻkoni") and give those owners a bot code
- [ ] Railway: confirm a volume is mounted at /app/media: after the 1.13.0 deploy the picture of promotion 7 must still open (docs/DEPLOY.md)
- [ ] Test the Mini App in Telegram on iOS (Desktop and Android work, 2026-12-22)
- [ ] Railway: decide API_DOCS_PUBLIC (docs are public now)
- [ ] Developer: run the M1 user test with 3–5 people (protocol and empty table in docs/PRD.md) and write the results
- [ ] Developer: screen reader pass with NVDA (Windows) or TalkBack (Android) on the 5 public pages; write what was hard
- [ ] Stakeholder: privacy policy and consent text (OPEN_QUESTIONS #51); the place for it is ready
- [ ] Developer: answer OPEN_QUESTIONS #40 (2FA), #42 (analyst sees history?); stakeholder: #41 (report delivery), #43 (tenant renames/deletes products)
- [ ] Security review: login now tells whether a login exists (developer's override 2026-12-19) — decide before deploy
- [ ] Deploy blocker: uploaded files (/media/) are not served with DEBUG=false; decide storage (OPEN_QUESTIONS #46, R2 or Railway volume) and serve it
- [ ] Deploy blocker: hosting accounts and choice: Vercel Hobby commercial use unconfirmed (read the ToS, OPEN_QUESTIONS #19); Railway plan (#20); domain owner (#15)
- [ ] After deploy: check X-Forwarded-For / REMOTE_ADDR on Railway and set NUM_PROXIES so the login limit sees the visitor, not Vercel (docs/DEPLOY.md step 4)
- [ ] After deploy: raise HSTS_SECONDS to 31536000 once the live site works over https
- [ ] Developer: first login of a new staff member (OPEN_QUESTIONS #52)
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
- [x] Bot: message to the tenant when a request is approved or rejected, with the reason (1.13.0)
- [x] Panel: notice for price changes, readable price rows (1.12.0)
- [x] 1.11.0 pushed and live, promotion dates correct on the site (2026-12-22) (1.11.0)
- [x] Panel: notice and number of waiting tenant requests; promotion dates in Tashkent time (1.11.0)
- [x] 1.10.0 pushed and live; tenant cabinet checked in real Telegram (developer, 2026-12-22)
- [x] Tenant cabinet in the Mini App; Django /admin/ is superadmin-only (1.10.0)
- [x] Main pushed; the live panel shows "4 MB gacha" (2026-12-22) (1.9.1)
- [x] Site and staff panel open on the phone again (developer, 2026-12-22); no code or DNS change of ours fixed it, cause not confirmed (docs/DEPLOY.md)
- [x] Railway APP_VERSION set: /health shows 1.9.1 (2026-12-22)
- [x] Panel image uploads: 4 MB limit below the Vercel proxy limit, clear message before sending (1.9.1)
- [x] Railway: APP_VERSION, MEDIA_ROOT, SERVE_MEDIA, RAILWAY_RUN_UID set; first superadmin created (developer, 2026-12-22)
- [x] Mini App checked on Android (developer screenshots, 2026-12-22)
- [x] Telegram bot and Mini App live (@mall_portal_bot): webhook set, SITE_URL www on Railway and Vercel (2026-12-22)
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
