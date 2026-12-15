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
