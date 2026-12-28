# Changelog

Notable changes to this project. Newest first. Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), versions: [SemVer](https://semver.org/).

<!--
Every release (end of a stage) gets one entry. The version in parentheses equals the VERSION file.

## YYYY-MM-DD — Short description (X.Y.Z)
Source: <who asked>, <date> (<their words or the reason>)

### Added
- One item per bullet; the first line stands alone.
### Changed
### Fixed
### Removed

Then: git tag -a vX.Y.Z -m "Short description" && git push --tags
-->

## 2026-12-29 — New navy and yellow look, "Asadbek Mall" (1.15.0)

Source: developer, 2026-12-28 and 2026-12-29 (own mockup; five steps on branch feature/navy-redesign)

### Added
- Home page: category bar with icons and store counts, six stores taken in turn from every category, and a services row (map, 3D view, Telegram bot).
- The footer shows the logo, phone, address, working hours and a link to the Telegram bot; it was one line of text.
- Phones and tablets: the menu opens from a button in the header; Esc, a tap outside or opening a page closes it.
- A logo (a shopping bag with an "A") in the header, the footer and the browser tab.

### Changed
- The site's colours are navy and yellow instead of beige and bronze; the staff panel takes the new colours only, its layout is the same.
- The site is called "Asadbek Mall". The bot takes the mall's name from the database, so it changes only in the staff panel.
- Headings use Montserrat Bold (self-hosted, 30 KB); body text and the staff panel keep system fonts.
- Home page: a picture of the mall building behind the search box, with opening hours, call and address under it; the category photo cards and the "Bizga keling" section are gone.
- The main button is yellow on every page, the tenants' cabinet included.
- Promotion cards are red, purple and navy, the same on the home, promotions and store pages.
- Map: the chosen store is bright yellow with a thick navy edge; the pin stays red.
- SVG icons replace emoji and text signs on the store list, store, map and "Biz haqimizda" pages.
- Link previews show the new building picture with the logo and the new name.

### Fixed
- Store list and map: the footer no longer jumps down while the page loads (mobile layout shift 0.077 and 0.047, now 0).

## 2026-12-26 — Search by goods, a simpler store list and a home page with photos (1.14.0)

Source: developer, 2026-12-26 (4-step frontend task on branch feature/search-home)

### Added
- Search finds stores by the goods they sell ("krossovka", "atir", "telefon"), in the site and the bot alike; Russian words also match when typed in Latin letters.
- Store list: "Ochiq / Yopiq" badge, kept up to date every minute, for stores whose hours are one range for every day.
- Home page: a mall photo behind the search box, category cards with photos, and example searches.
- Promotion cards say "N kun qoldi" in the last 7 days and "Bugun tugaydi" on the last day; a promotion that ends while the page is open disappears, and the home section with it when none is left.
- Link previews (Telegram, social networks) show a picture and the mall's description in Uzbek or Russian.
- docs/IMAGES.md: where every photo comes from, its licence and the brand names visible in it.

### Changed
- Store list opens with all stores; the order is search, category buttons, floor buttons, then a small block filter.
- Search matches the start of words, whole words first, so "etik" no longer finds cosmetics shops; "oyoq kiyim" means footwear.
- On phones the "Xaritada" link sits in the store card's corner, so each card is about 15 px lower.
- The site and the bot speak of one mall with blocks: "Blok" / "Блок" instead of "Bino" / "Корпус" (the 3D demo is unchanged).

### Fixed
- Choosing "Hammasi" for the category no longer shows 0 stores.
- A made-up store address (/stores/anything) answers 404 from the cached store list without a request to the backend, so nobody can use up the site's API limit with random addresses.
- Staff panel: the visitor's address for the login limit is sent only when the panel runs on Vercel; on another host a caller can no longer choose their own address.
- Staff panel: requests to the API in any letter case (/API/admin/...) or through /media/.. now carry the visitor's address, so every login attempt counts against that person's own limit.
- "Biz haqimizda" said 12 floors; it now shows 4 blocks, 3 floors and 60 stores (no block count when the mall has one block).
- Demo store descriptions say "Gulshan bloki" / "в блоке Гулшан" instead of "binosi" / "в корпусе".
- seed_demo fills each demo store's goods from the goods list instead of the category name, and stops if a store has none.

### Removed
- The Inter and Lora web fonts, in the site and the staff panel: they were downloaded (229 KB per page) but never drawn, because the design uses system fonts. Nothing looks different; mobile Lighthouse /uz and /ru 96, LCP 2.7–2.8 s.

## 2026-12-23 — Panel login limit counts each person (1.13.3)

Source: independent review of 1.13.2; developer, 2026-12-23 ("qolgan havni tekshir hatolik bersa tuzat")

### Fixed
- Somebody else's failed logins no longer lock the staff out of the panel: each visitor has their own limit. Needs PANEL_PROXY_SECRET on Railway and in the panel's Vercel project; without it the limit stays shared.

## 2026-12-23 — Rate limits work on direct API calls (1.13.2)

Source: Phase 5 audit, 2026-12-23 (developer: "loyhani toliq tekshirib chiq")

### Changed
- Public API limit per address is 600 requests a minute, was 120: the site's own server reads the API from a shared address.

### Fixed
- Login, two-factor and public API limits did not stop calls sent straight to the API's address on Railway; visitors are now counted by the X-Real-IP header that Railway sets.
- The login and two-factor block lasts the full 15 minutes; it used to end 5 minutes after the last try.
- Many visitors at once can no longer push the login counters out of the cache table.

## 2026-12-23 — The 3D page no longer freezes phones (1.13.1)

Source: developer, 2026-12-23 ("3d sahifasi mobil tezligiga nima halal beryabdi tekshir va kamchilikni to'g'irla")

### Changed
- A device without a usable graphics card gets the shop list at once, with a "3D view" button, instead of about 15 seconds of trying.
- The 3D scene stops drawing while it is scrolled out of view.

### Fixed
- The 3D page blocked the main thread: shaders now compile in the background, and about 700 still objects are placed once instead of on every frame.
- The title and the list of buildings are in the page's HTML; before, visitors saw only "loading" until the script ran.
- The page no longer jumps when it switches from 3D to the list by itself.

## 2026-12-22 — The bot tells the tenant about the decision (1.13.0)
Source: developer, 2026-12-22 ("the store owner must get a notification that the request was approved or rejected")

### Added
- Telegram bot: when staff approve or reject a request, the tenant who sent it gets a message in their language (uz/ru) with what it was about and, for a refusal, the reason.
### Changed
- Staff panel: the hint under the refusal reason says that the bot sends it to the tenant.

## 2026-12-22 — A notice for every kind of tenant request (1.12.0)
Source: developer, 2026-12-22 ("notifications for any request that needs one")

### Added
- Staff panel: price changes, which take effect without approval, now have their own notice ("3 ta narx oʻzgardi") in the top bar and the short message. It goes away for a staff member who opened the list. The other five kinds of request were already announced.
### Changed
- Moderatsiya list: a price change shows the product and both prices ("Krossovka: 250 000 → 199 000").
### Fixed
- Moderatsiya list: a click on a notice refreshes the list when it is already open, and a late answer no longer replaces the list of a newer filter.

## 2026-12-22 — Staff see new tenant requests at once (1.11.0)
Source: developer, 2026-12-22 (screenshots: a promotion's picture did not open; a new request was visible only inside Moderatsiya)

### Added
- Staff panel: a notice in the top bar and a number next to "Moderatsiya" show how many tenant requests wait, on every page. A request that arrives while the panel is open also shows a short message within 30 seconds. Only roles that moderate see it.
### Fixed
- Promotion dates on the site were one day early (21 December was shown as the 20th): dates are now shown in Tashkent time, and the end date is the last day the promotion works.
- A picture whose file cannot be loaded no longer shows a broken icon on the site. This hides the symptom only: files lost on the server come back by uploading them again after the Railway volume is attached (docs/DEPLOY.md).

## 2026-12-22 — Tenant cabinet moves to the Telegram Mini App (1.10.0)
Source: developer, 2026-12-22 ("move the tenant cabinet out of the admin panel into the Mini App")

### Added
- Tenant cabinet in the Mini App (uz/ru): own store contacts, products, promotions and the list of sent requests with their status and the reason of a refusal. It opens from "Kabinet" in the Mini App menu or the "Kabinetni ochish" button in the bot's tenant menu.
- The cabinet has no login or password: Telegram's signed data is checked on every call, and the account must be linked to a store with the one-time code.
### Changed
- Django /admin/ opens only for a superadmin with a two-factor code. An old tenant login gets a message that the cabinet moved to the Mini App.
- Tenant pages are not counted as site visits in the analytics.
### Fixed
- Unlinking a tenant can no longer be undone by a bot message being handled at the same moment.
- Damaged Telegram data gets a refusal instead of a server error; promotion days must be between 2000 and 2100.
- Deleting a store also takes the staff flag from its old tenant login.
- When a tenant clears a promotion's conditions, approving the change now clears them (before, it was silently ignored).
### Removed
- The tenant cabinet inside Django /admin/ (Mening doʻkonim, Mahsulotlarim, Aksiyalarim, Soʻrovlarim) and creating tenant logins there. Existing tenant logins stay in the database, read-only.

## 2026-12-22 — Image uploads in the staff panel over the Vercel proxy (1.9.1)
Source: developer, 2026-12-22 ("admin parelda aksiyada baner uchun rasm yuklasa ham bolmayabdi")

### Fixed
- Photos from about 4.4 MB failed with a general "server error" in the live staff panel: the Vercel proxy drops such uploads before they reach the backend. The limit is now 4 MB, and the panel says at once that the photo is too big, without sending it (promotion banner, home banner, store photos).

### Changed
- Upload hints in the panel say "up to 4 MB" (was 5 MB).

## 2026-12-20 — Security fixes from the independent review, phone layout of the panel (1.9.0)
Source: developer, 2026-12-20 ("4 faza yakuni uchun loyhani toliq tekshirib chiqqat barcha kamchiliklarni to'girla")

### Added
- Security headers on the public site and the staff panel: HSTS, nosniff, referrer and permissions policies, a content security policy without script rules.
- The backend sends plain http to https in production; HSTS starts at one hour (HSTS_SECONDS).

### Changed
- New recovery codes ask for the password again.
- Password checks inside a signed-in session (password change, new recovery codes) have the same rate limit as the login.
- Rate-limit counters are shared by all backend workers and survive restarts (database cache table, created by `migrate`).
- The Mini App language check has its own limit, so site traffic cannot block Mini App users.
- On phones the staff panel's top bar scrolls away with the page instead of covering a quarter of the screen.

### Fixed
- Passwords could be checked without any limit through an HTTP Basic header on the public API.
- A floor plan uploaded through Django /admin/ skipped the SVG cleaner; the plan is now uploaded only in the staff panel.
- An Excel file with a far-away cell reference could exhaust the server's memory; files past column 50 are refused.
- Duplicate "HomeBanner" name in the OpenAPI schema.

## 2026-12-19 — Account page, DEMO label, translated password errors, PRD measurements (1.8.0)
Source: developer, 2026-12-19 ("mana qolgan 4 ta kichik bukarni tuzat", items 10–13)

### Added
- Staff panel "My account" page: change your own password and get new recovery codes (shown once); the name in the top bar opens it.
- DEMO label in the staff panel for invented seed_demo data: next to stores, promotions and mall info, in the top bar, and a dashboard notice while demo data exists.
- PRD measurement section: mobile Lighthouse results of the production build (median Performance 85–90 on 6 pages), accessibility tree and keyboard check, and the M1 user test protocol with an empty results table.

### Fixed
- The public site and the staff panel have a tab icon; browsers no longer log a 404 for /favicon.ico.

### Changed
- Password rule errors (too short, too common, only digits, too similar to the login or name, wrong current password) show in Uzbek or Russian instead of Django's English text.

## 2026-12-19 — Login error reasons and theme script fix (1.7.1)
Source: developer, 2026-12-19 ("xatolik bo'lsa … xatolik sababini ko'rsatsin kerakli tilda"; console error screenshot)

### Changed
- The staff panel login says why it failed, in Uzbek or Russian: unknown login, wrong password, blocked account, no access to the panel, wrong code, too many attempts, database unreachable, server not answering, no connection.
- Panel pages show "database unreachable" or "server not answering" instead of a general error when the backend fails.
- The language switch in the staff panel reloads the page.

### Fixed
- Console error "Encountered a script tag while rendering React component" after switching the panel language: the theme script now uses next/script (beforeInteractive) and the switch no longer re-renders the root layout in the browser.
- API requests that fail because the database is unreachable answer JSON 503 with a code instead of an HTML error page.

## 2026-12-19 — Staff panel pages and gap review fixes (1.7.0)
Source: docs/STAGES.md Stage 13; the developer, 2026-12-19 ("aytilgan 9 kamchilik ... tuzat").

### Added
- Staff panel pages: login with 2FA setup and recovery codes, dashboard, stores, moderation (old vs new, approve, reject with a reason), promotions, floors and map, analytics with charts and table views, content, tenants, users, audit log.

- Page views from the site and the Mini App (TZ 3 "site visits"): counted without any id, shown on the dashboard, in the analytics page with its own chart and in the CSV; labelled as pages, not people.
- Place for the privacy policy: uz/ru fields in the staff panel's Content page; the site's /privacy page and the footer link appear only once the mall's text is entered (the text itself comes from the mall or its lawyer).
- Structured data for search engines (schema.org JSON-LD): ShoppingCenter on the home page, Store on each store page, built only from saved data (no opening hours: they are free text).
- Store import from CSV or Excel (.xlsx) in the staff panel: the file is checked first and every row shows what would happen; then all rows are saved at once or none, each in the audit log.
- Categories page in the staff panel: add, rename and reorder categories (no delete: stores point to them).

### Changed
- The public site shows what the staff panel uploads: store photos (first one on the card, the rest in a gallery), floor plans on the map, promotion banners, home page banners (new /api/banners: published, with a picture, within their dates), the "about" text and the video link; the old addresses stay as the fallback.

- Staff panel guide (admin/README.md): who sees what, first login with the authenticator app, everyday tasks; README describes the panel as it is now, with three screenshots.

### Fixed
- Django /admin/ asks superadmins for a two-factor code and refuses content managers and analysts, who could open it with a password alone.

## 2026-12-18 — Staff panel backend API with two-factor login and audit log (1.6.0)
Source: docs/STAGES.md Stage 12; written on 2026-12-19 from git history (commit 1bc3458), as no release had been recorded.

### Added
- Staff panel API under /api/admin/: session cookie, CSRF and a TOTP two-factor code (django-otp) with recovery codes; 10 attempts per 15 minutes per IP.
- Audit log of every change with old and new values, written in the same transaction as the change.
- Endpoints for stores and photos, floors, zones and SVG plans, promotions and banners, mall info and home banners, tenant invites, users, moderation, analytics (JSON and CSV), dashboard.
- Role tests for every endpoint: a request without the permission gets 403.

## 2026-12-18 — Staff panel app and its design system (1.5.0)
Source: docs/STAGES.md Stage 11; written on 2026-12-19 from git history (commit f7479e4).

### Added
- Separate Next.js app `admin/` on port 3001 with no-index and frame-deny headers.
- Brand tokens copied from the public site (a test checks the copy), denser sizes, status colours, dark mode.
- Components: table, filter bar, form fields, modal, toast, badge, empty state, loading, pagination; sample page /uz/design-system.

## 2026-12-18 — Anonymous analytics and reports (1.4.0)
Source: docs/STAGES.md Stage 9; written on 2026-12-19 from git history (commit 1b27fc0).

### Added
- Events for searches, store card views, phone and Telegram clicks and promotion views from the site, Mini App and bot; no IP, cookie or user id is stored.
- Reports page by day, week and month and by channel: successful search share, search to card, card to contact, top and not-found queries, store ranking, content completeness.

## 2026-12-18 — Roles and tenant cabinet (1.3.0)
Source: docs/STAGES.md Stage 8; written on 2026-12-19 from git history (commit 1b27fc0).

### Added
- Roles from code (`accounts/roles.py`): Superadmin, content manager, analyst, tenant; groups rebuilt after every migrate.
- Tenant cabinet in the admin: own store contacts, products and promotions only; changes wait for approval, a price changes at once.

## 2026-12-18 — Telegram Mini App for visitors (1.2.0)
Source: docs/STAGES.md Stage 7; written on 2026-12-19 from git history (commit cfd4868).

### Added
- The bot's map and block buttons open the site as a Telegram Mini App, with Telegram's Back button and the site's colours.
- Telegram launch data is verified on the server (HMAC, 24 hours); forged data gets 403.

## 2026-12-18 — Telegram bot for visitors and tenants (1.1.0)
Source: docs/STAGES.md Stage 6; written on 2026-12-19 from git history (commit cfd4868). Not yet tried with a real token.

### Added
- Bot menu from TZ 4: find a store, floor map, promotions, about, address and hours, contact, language.
- Search by name, product and category in Uzbek Latin and Cyrillic and Russian, typo-tolerant, shared tests with the site.
- Tenant mode: link a store with a one-time code, send products and promotions for approval.
- Webhook with a secret token and rate limit; local polling command.

## 2026-12-17 — Quality pass, 3D shop picker demo and building blocks (1.0.0)
Source: docs/STAGES.md Stage 5 and the 3D demo section; written on 2026-12-19 from git history. Not done from Stage 5: deploy, mobile Lighthouse, independent review (Phase 5).

### Added
- Typo-tolerant search, sitemap.xml and robots.txt, content completeness check (`check_content`).
- Admin login limit (10 attempts per IP in 15 minutes) and public API throttling (120 per minute).
- Design tokens with an opt-in dark theme; phone and tablet layout.
- 3D shop picker demo at /uz/3d and /ru/3d with a list fallback (concept, not in the TZ).
- Building blocks: 4 blocks x 3 floors, 60 demo shops; blocks on the store list, store page and map.

### Fixed
- WCAG 2.1 AA: skip link, 44 px tap targets, contrast and focus, heading order.

## 2026-12-16 — Home, promotions and about pages (0.4.0)
Source: docs/STAGES.md Stage 4; written on 2026-12-19 from git history (commit 714a547). Not deployed.

### Added
- Home page with banner, search, categories, current promotions, hours, address and contacts.
- Promotions page showing only running promotions; a store page lists its own promotions.
- About and contact page.
- On-demand page revalidation after an admin save, and a 60 s fallback.

## 2026-12-16 — Interactive floor map (0.3.0)
Source: docs/STAGES.md Stage 3; written on 2026-12-19 from git history (commit 048a9eb). Not deployed.

### Added
- SVG floor map with a floor switcher, highlighted zone and red pin, zoom buttons, drag and pinch.
- "Show on map" from the store list and store page; a zone opens its store card; keyboard selection.

## 2026-12-15 — Bilingual store catalog (0.2.0)
Source: docs/STAGES.md Stage 2; written on 2026-12-19 from git history (commit deab6e5). Not deployed.

### Added
- /uz and /ru routes, store list with search and category and floor filters, store page with phone and Telegram links.

## 2026-12-15 — Backend, database and demo data (0.1.0)
Source: docs/STAGES.md Stage 1; written on 2026-12-19 from git history (commit a4634a8). Not deployed.

### Added
- Django backend with catalog, promotions and mall info, bilingual fields and the Django admin.
- Demo data command (`seed_demo`), public read API, /health with the version, Swagger UI.
- Docker setup for local development.
