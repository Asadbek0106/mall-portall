## Now
Phase 4: Stages 2–4 and the 3D shop picker demo (/uz/3d, exterior from the developer's reference image) built locally; 45 frontend + 19 backend tests pass. Committed and pushed (4bc9947, 2026-12-16).
Local: on-demand revalidation and admin/API rate limits done and tested (28 backend + 49 frontend tests). Next step: deploy (developer opens Neon, Railway, Vercel accounts).

## Open
- [ ] 3D demo: check Lighthouse mobile on /uz/3d and other pages after deploy; test inside a real Telegram Mini App (OPEN_QUESTIONS #29)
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
