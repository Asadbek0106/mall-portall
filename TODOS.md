## Now
Phase 4: 1.8.0 closes the 4 minor gaps: My account page, DEMO label, uz/ru password errors, local mobile Lighthouse (median 85–90).
Deploy readiness check (2026-12-19): not ready. 3 blockers: DRF Basic auth (HIGH, confirmed), /media not served without DEBUG (#46), hosting choice/accounts (#15, #19, #20).
Next: fix the HIGH finding, decide file storage, then Phase 5. M1 test and screen reader pass still wait on the developer.

## Open
- [ ] Developer: run the M1 user test with 3–5 people (protocol and empty table in docs/PRD.md) and write the results
- [ ] Developer: screen reader pass with NVDA (Windows) or TalkBack (Android) on the 5 public pages; write what was hard
- [ ] Stakeholder: privacy policy and consent text (OPEN_QUESTIONS #51); the place for it is ready
- [ ] Developer: answer OPEN_QUESTIONS #40 (2FA), #42 (analyst sees history?); stakeholder: #41 (report delivery), #43 (tenant renames/deletes products)
- [ ] Security review: login now tells whether a login exists (developer's override 2026-12-19) — decide before deploy
- [ ] Deploy blocker (HIGH, confirmed): DRF default auth includes HTTP Basic, so passwords can be guessed on /api/stores without any limit (140 wrong tries in a minute, no 429); set DEFAULT_AUTHENTICATION_CLASSES to Session only and add a test
- [ ] Deploy blocker: uploaded files (/media/) are not served with DEBUG=false; decide storage (OPEN_QUESTIONS #46, R2 or Railway volume) and serve it
- [ ] Deploy blocker: hosting accounts and choice: Vercel Hobby commercial use unconfirmed (read the ToS, OPEN_QUESTIONS #19); Railway plan (#20); domain owner (#15)
- [ ] Security (MEDIUM): floor plan SVG uploaded via Django /admin/ skips clean_svg and is rendered raw on /map (catalog/admin.py FloorAdmin)
- [ ] Security (MEDIUM): login limiter behind Vercel+Railway may see Vercel's IP; LocMemCache with 2 gunicorn workers gives ~20 tries, not 10; check X-Forwarded-For after deploy, use a shared cache
- [ ] Security (LOW): HSTS + SSL redirect on the backend (check --deploy W004/W008), security headers on the public site, CSP on admin
- [ ] Security (LOW): XLSX import has no column bound (cell r="ZZZZZZZZ1" can exhaust memory); recovery codes renew without asking the password again
- [ ] Security (LOW): Mini App language endpoint shares one 120/min bucket for all users (calls come from the Next server)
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
- [ ] 4. Build: stage by stage, VERSION + CHANGELOG + git tag per stage
- [ ] 5. Ship: live URL, docs/DEPLOY.md with rollback steps
- [ ] 6. Reflect: PORTFOLIO.md, ai-log/PROGRESS.md

## Done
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
