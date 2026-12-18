## Now
Phase 4: admin panel — Stage 13b done (Floors/map, Dashboard, Analytics, Content, Tenants, Users, Audit; backend 147, admin 59, frontend 99 tests); not committed yet.
Next: the developer decides — Account page + closing Django /admin/ (rest of Stage 13), or Stage 14 (review and polish).

## Open
- [ ] Admin: Account page (own password, new recovery codes) and closing Django /admin/ for non-superadmins + OTPAdminSite (Stage 13)
- [ ] Admin: password validator errors come back in English from Django (uz translation missing) — translate in Stage 14
- [ ] Developer: answer OPEN_QUESTIONS #40 (2FA), #42 (analyst sees history?); stakeholder: #41 (report delivery), #43 (tenant renames/deletes products)
- [ ] Independent review of the public endpoints (/api/events, /api/telegram/*) and the tenant cabinet before deploy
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
- [x] Fork the template (0.0.0)
- [x] Phase 1 brainstorm: notes, open questions, PRD v0.3 (0.0.0)
- [x] Phase 2 research: docs/RESEARCH.md, stack decision (0.0.0)
- [x] Phase 3 planning: ARCHITECTURE, STAGES, decisions, README, design A (0.0.0)
- [x] Docker: backend and frontend Dockerfiles (dev/prod), docker-compose for local dev (0.0.0)
