<h1 align="center">Asadbek Mall Portal</h1>

<p align="center">
  An online directory for a shopping mall: visitors find any store, see it on an interactive floor map and check current promotions, in Uzbek and Russian.<br>
  <sub>Version 1.15.0 · web, Telegram bot and Mini App · Next.js, Django REST Framework, PostgreSQL</sub>
</p>

<p align="center"><b>Live demo:</b> <a href="https://www.mallportal.uz">www.mallportal.uz</a> · Telegram <a href="https://t.me/mall_portal_bot">@mall_portal_bot</a> (staff panel: admin.mallportal.uz; deploy notes: docs/DEPLOY.md) · <a href="#part-2-for-engineers">For engineers</a></p>

---

# Part 1: the product

## Finding a store in a big mall

A large mall has dozens or hundreds of stores on several floors. A visitor who wants shoes or cosmetics has no quick way to learn which stores sell them, which floor they are on, or which promotions are running today. The mall also has no digital showcase that matches its level.

This project is a mobile-first website for a mall (the real client's name is removed; "Asadbek Mall" is an invented demo name). A visitor searches by store name or category, opens the store card with phone and Telegram contacts, and sees the store marked on the floor map. An admin keeps stores and promotions up to date from one panel, with roles (Superadmin, content manager, analyst, tenant): a tenant manages only their own store and their changes go public after approval; an analyst sees reports of searches, store views and contact clicks.

## What the visitor can do

The live demo runs with demo data (the site is at 1.14.0; this repository is at 1.15.0, not deployed yet). A short silent [demo video](docs/demo.mp4) (Uzbek captions) shows the site, the bot, the Mini App and the staff panel.

<p align="center"><img src="docs/screenshots/site-home.jpg" alt="Home page on a phone: mall photo with the search box and example searches, opening hours, call and address buttons" width="30%"> <img src="docs/screenshots/site-stores.jpg" alt="Store list on a phone: search, category and floor buttons, block filter, stores with an open badge and a map link" width="30%"> <img src="docs/screenshots/site-map.jpg" alt="Floor map on a phone: the chosen store is yellow with a red pin" width="30%"></p>
<p align="center"><sub>The site's new look at phone size, 29 December 2026, from a local build: the live demo shows the older look until the next deploy. The mall and the stores are invented.</sub></p>

- **Find a store fast:** search by store name or by what you want to buy ("krossovka", "atir"), filter by category, floor and block, in Uzbek or Russian. Stores with simple daily hours show whether they are open now.
- **See where it is:** pick a store and the map opens on the right floor with the store's zone highlighted and a red marker. The demo has three floors, so floor switching is shown.
- **Check promotions:** only active promotions are listed; the last 7 days show how many days are left, and expired ones disappear on their own, even on an open page.
- **Contact the store:** one tap to call or open the store's Telegram.

- **Telegram bot** (same database as the site): menu from the client's brief (find a store, floor map, promotions, about, address and hours, contact, language), search in Latin and Cyrillic Uzbek and Russian, a store card with "Show on the map" that opens the site's map inside Telegram.
- **Telegram Mini App:** the site's map, stores and promotions open inside Telegram like an app (from the bot's buttons and the chat menu button): Telegram's Back button, the site's colours in Telegram's header, the language chosen in the bot. Telegram's launch data is verified on the server. A store owner linked with a one-time code can send new products, promotions and promotion edits; they go public after an admin approves them, while a price change takes effect at once. The bot tells the owner about each decision, with the reason of a refusal.

Store owners manage their own contacts, products and promotions in a cabinet inside the Telegram Mini App. Out of scope: online payments and marketplace. See [PRD](docs/PRD.md).

---

# Part 2: for engineers

## How it fits together

- **Frontend** (`frontend/`, Next.js on Vercel): pages rendered on the server and cached (ISR); the browser never calls the backend directly.
- **Backend** (`backend/`, Django + Django REST Framework on Railway): the public API for the site and the bot, the staff panel API (`/api/admin/`), the tenant cabinet API for the Mini App, and the Django admin (superadmins with a two-factor code).
- **Staff panel** (`admin/`, Next.js): the mall staff's daily tool, by role; see [admin/README.md](admin/README.md).
- **Database** (PostgreSQL on Neon): stores, floors, zones, categories, promotions, mall info; texts in Uzbek and Russian.
- **Map** (`frontend/public/maps/`): one inline SVG per floor; each zone's `id` matches a zone code in the database.

Details: [Architecture](docs/ARCHITECTURE.md).

## Run it locally

Needs Docker Desktop (running). Node.js and Python do not have to be installed.

```bash
git clone https://github.com/Asadbek0106/mall-portall.git
cd mall-portall
cp .env.example .env        # then fill SECRET_KEY and POSTGRES_PASSWORD
docker compose up --build
```

- Backend: http://localhost:8011/health (port 8011 so it does not clash with other projects; change with `BACKEND_PORT`)
- Staff panel: http://localhost:3001 — where the mall's staff work: stores (with CSV/Excel import), tenant change moderation, promotions, floors and map, categories, content (mall info, home banners, privacy policy text), tenants, users, analytics and audit. Roles: **Superadmin**, **Kontent-menejer**, **Analitik**; every login needs a password and a TOTP code. Who sees what and everyday tasks: [admin/README.md](admin/README.md). The first superadmin: `docker compose exec backend python manage.py createsuperuser`, then log in to the panel (it shows the QR code for the authenticator app on the first login). API: http://localhost:8011/api/admin/ (session cookie + CSRF + TOTP, permissions by role).
  <p><img src="docs/screenshots/admin-dashboard.jpg" alt="Staff panel home: changes waiting, active promotions, page views and other counters" width="32%"> <img src="docs/screenshots/admin-stores.jpg" alt="Staff panel store list with filters, import and add buttons" width="32%"> <img src="docs/screenshots/admin-analytics.jpg" alt="Staff panel analytics: totals and a weekly page view chart" width="32%"></p>
  <sub>Local demo data, 2026-12-19: the store names are invented, the counters come from test clicks.</sub>
- Django admin: http://localhost:8011/admin/ — not for daily work. It opens only for a Superadmin with a two-factor code. Content managers and analysts use the staff panel, tenants (store owners) the Mini App. Groups are rebuilt from `backend/accounts/roles.py` after every migrate (`manage.py sync_roles`).
- Frontend: http://localhost:3000 (opens /uz or /ru by browser language): home, store list with search and filters, store pages, floor map (3 floors, red pin, zoom), 3D shop picker demo at /uz/3d (synthetic: one long 3-storey building of 4 blocks with shop fronts and sign boards; day/night, shadows, a living plaza, furnished shop interiors when a floor is opened; quality adapts to the device; list fallback without WebGL), promotions, about; a privacy page appears once the mall's text is entered in the staff panel
- Tests: `docker compose exec frontend npm test`, `docker compose exec admin npm test`, `docker compose exec backend python manage.py test`
- API docs (Swagger UI): http://localhost:8011/api/docs/ (open to everyone only in local development; in production only signed-in staff accounts).
- Demo data: `docker compose exec backend python manage.py seed_demo`
- Telegram bot: put `TELEGRAM_BOT_TOKEN` (from @BotFather) in `.env`, restart (`docker compose up -d backend`), then run `docker compose exec backend python manage.py run_bot_polling` and write to the bot. Set `SITE_URL` to a public `https://` site address so the store card shows "Xaritada koʻrish" as a button (without it the bot works, links are hidden). Mini App (the "📱 Mini App" button left of the message field): Telegram opens only `https://` addresses. Locally: `docker compose --profile tunnel up -d tunnel`, take the `https://….trycloudflare.com` address from `docker compose logs tunnel`, then `docker compose exec backend python manage.py run_bot_polling --site-url https://….trycloudflare.com` (the address is public while the tunnel runs; stop it with `docker compose stop tunnel`). Tenant cabinet: create a code in the staff panel → Ijarachilar; the owner sends `/ijarachi CODE` to the bot, then opens "Kabinet" in the Mini App (`/uz/cabinet`; no login or password, a normal browser shows only a notice). Their changes are approved in the staff panel → Moderatsiya.
- Optional `REVALIDATE_SECRET` in `.env`: then an admin save rebuilds the site's pages at once (otherwise within 60 s). Admin login allows 10 attempts per IP in 15 minutes; the public API allows 120 requests per minute.

## Deploy

See [docs/DEPLOY.md](docs/DEPLOY.md): from scratch, the CI gate and rollback. [CI](.github/workflows/ci.yml) runs the tests on every push to `main` and every pull request.

## Docs

[PRD](docs/PRD.md) · [Architecture](docs/ARCHITECTURE.md) · [Stages](docs/STAGES.md) · [Decisions](docs/decisions.md) · [Research](docs/RESEARCH.md) · [Changelog](CHANGELOG.md) · [Images](docs/IMAGES.md) · [What I learned](PORTFOLIO.md)

<sub>Built with the Mohirdev end-to-end template, see [guide/README.md](guide/README.md).</sub>
