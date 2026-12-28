## Now
The live site runs 1.14.0. Release 1.15.0 (the new look) is prepared on feature/navy-redesign: VERSION and CHANGELOG are written, not merged, not tagged, not deployed.
Next: the developer opens the pull request and merges it, then tag v1.15.0 on main and the checks in docs/DEPLOY.md step 8.
Before a real client: daily backups, error monitoring and the privacy text are still missing (docs/PRD.md section 17).

## Open
- [ ] An unknown address (/uz/anything) shows Next.js's own English 404 page without the header; ours is shown only for unknown stores (already so before the redesign)
- [ ] 3D page: text signs instead of SVG icons on 4 buttons (day, night, call, Telegram); it was outside redesign step 4
- [ ] Developer: OK to delete the 12 photos the home page no longer uses (hero.webp, hero-800.webp, 5 categories x 2; docs/IMAGES.md)?
- [ ] Developer, after the deploy: change the mall's name to "Asadbek Mall" in the live panel (page titles and the bot take it from the database)
- [ ] Developer: set APP_VERSION on Railway at every release. /health shows this variable, not the code's version, so 1.13.3 there does not prove that the code is old; check the commit in Railway → Deployments
- [ ] Later (developer, 2026-12-26): OPEN_QUESTIONS #59 rest (separate limit for the site server, keep the last good page on 429), #60 (log a missing X-Real-IP), #61 (two missing tests)
- [ ] After the next deploy: the login limit checks in docs/DEPLOY.md step 8 (OPEN_QUESTIONS #62)
- [ ] Live panel: import the new tovar-turlari-import.csv (goods + block descriptions). Compared with the live API on 2026-12-26: in all 60 descriptions only the block word differs; the goods differ in all 60 (live still has the category names). To undo, import jonli-zaxira-2026-12-26.csv (live goods and descriptions, 60 rows, checked against the live API); the old tovar-turlari-import-oldin-2026-12-26.csv has no descriptions and cannot undo it
- [ ] ai-log: the prompt hook did not save the prompts sent after 11:40 on 2026-12-26 to ai-log/raw; find out why
- [ ] Developer: change something in the panel and see it on the site at once (proves REVALIDATE_SECRET is the same on both sides)
- [ ] Developer: decide on daily backups (OPEN_QUESTIONS #56) and error/uptime monitoring (#57)
- [ ] Pillow: upgrade when a fix for CVE-2026-137940 is released (not reachable from our code)
- [ ] Before a real client handover: staff manual, training, separate test environment, ownership of domain and hosting (#15)
- [ ] Live content is empty: banners, store photos, "about" text (stakeholder material, #26)
- [ ] Raise HSTS_SECONDS from 3600 to 31536000 on Railway and both Vercel projects — after the hosting is final
- [ ] Manually check RESEARCH.md section 6 items
- [ ] Check for old tenant logins in production (/admin/ → Users, column "Ijarachi doʻkoni") and give those owners a bot code
- [ ] Test the Mini App in Telegram on iOS (Desktop and Android work, 2026-12-22)
- [ ] Developer: run the M1 user test with 3–5 people (protocol and empty table in docs/PRD.md) and write the results
- [ ] Developer: screen reader pass with NVDA (Windows) or TalkBack (Android) on the 5 public pages; write what was hard
- [ ] Stakeholder: privacy policy and consent text (OPEN_QUESTIONS #51); the place for it is ready
- [ ] Developer: answer OPEN_QUESTIONS #42 (analyst sees history?); stakeholder: #41 (report delivery), #43 (tenant renames/deletes products)
- [ ] Security review: login now tells whether a login exists (developer's override 2026-12-19) — decide before deploy
- [ ] Hosting choice: Vercel Hobby commercial use unconfirmed (read the ToS, OPEN_QUESTIONS #19); Railway plan (#20); domain owner (#15)
- [ ] Developer: first login of a new staff member (OPEN_QUESTIONS #52)
- [ ] Stage 14 rest: design critique from screenshots, contrast measurement, error/empty/long text states in the panel
- [ ] Stage 15 rest: testing-strategy note; component tests for the panel (vitest has 72 lib tests, no component tests)
- [ ] 3D page: check on a real phone and inside a real Telegram Mini App (OPEN_QUESTIONS #29)
- [ ] 3D demo: measure fps of the enriched scene on a real mid-range phone; tune the medium tier if under 30 fps
- [ ] Stakeholder: status names and whether the 3D concept is wanted (OPEN_QUESTIONS #28, #30)
- [ ] Developer: confirm the 4 buildings are 4 blocks of one building as in the reference image (OPEN_QUESTIONS #31)
- [ ] Stakeholder: real photos, drone video and real floor plans (OPEN_QUESTIONS #26, #27)
- [ ] Give the deadline date (OPEN_QUESTIONS #22)

## Phases
None left.

## Done
- [x] New navy and yellow look in 5 steps: colours, header and footer, home page, other pages, full check (1.15.0)
- [x] Search by goods, simpler store list, home page with photos, one mall with blocks (1.14.0)
- [x] Phase 6. Reflect: PORTFOLIO.md, demo video, public repo, PROGRESS.md (1.13.3)
- [x] Phase 5. Ship: live on mallportal.uz, DEPLOY.md with rollback, /health, CI gate, full audit (1.13.3)
- [x] PANEL_PROXY_SECRET and REVALIDATE_SECRET set (developer, 2026-12-23); live panel limit counts the visitor, not Vercel (1.13.3)
- [x] Login limit through the panel: one counter per visitor (1.13.3)
- [x] 1.13.2 live: direct API calls get 429, a fake address does not help (2026-12-23) (1.13.2)
- [x] Full audit against the PRD, TZ and the client's voice messages (docs/PRD.md section 17) (1.13.2)
- [x] 1.13.1 live; /uz/3d mobile Lighthouse 48 -> 100 (2026-12-23) (1.13.1)
- [x] 3D page: cause of the mobile freeze found and fixed (1.13.1)
- [x] Developer: Vercel "Deployment Checks" on in both projects, test promotion removed (2026-12-23) (1.13.0)
- [x] Developer: CI passed on GitHub, Railway "Wait for CI" is on (2026-12-23) (1.13.0)
- [x] Live mobile Lighthouse: 6 main pages 99-100, 3D page 48 (PRD M4, 2026-12-22) (1.13.0)
- [x] DEPLOY.md: from scratch, CI gate, rollback of every part; CI workflow; README screenshots of the site (1.13.0)
- [x] Live: a promotion approved in the panel appears on the site (id 9, 2026-12-22) (1.13.0)
- [x] Developer: Railway volume, APP_VERSION, Swagger closed (403), login limit checked, bot messages received (2026-12-22) (1.13.0)
- [x] 1.12.0 and 1.13.0 pushed; new code confirmed live from outside (1.13.0)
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
