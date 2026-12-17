<h1 align="center">Asadbek Mall Portal</h1>

<p align="center">
  An online directory for a shopping mall: visitors find any store, see it on an interactive floor map and check current promotions, in Uzbek and Russian.<br>
  <sub>Version 0.0.0 (planning done, build not started) · web · Next.js, Django REST Framework, PostgreSQL</sub>
</p>

<p align="center"><b>Live demo:</b> not deployed yet (planned for Stage 1) · <a href="#part-2-for-engineers">For engineers</a></p>

---

# Part 1: the product

## Finding a store in a big mall

A large mall has dozens or hundreds of stores on several floors. A visitor who wants shoes or cosmetics has no quick way to learn which stores sell them, which floor they are on, or which promotions are running today. The mall also has no digital showcase that matches its level.

This project is a mobile-first website for a mall (the real client's name is removed; "Asadbek" is an invented demo name). A visitor searches by store name or category, opens the store card with phone and Telegram contacts, and sees the store marked on the floor map. An admin keeps stores and promotions up to date from one panel.

## What the visitor will be able to do

The screens are not built yet; this section lists what the first version (1.0.0) promises. Screenshots with demo data will be added at the end of each stage.

- **Find a store fast:** search by name, filter by category and floor, in Uzbek or Russian.
- **See where it is:** pick a store and the map opens on the right floor with the store's zone highlighted and a red marker. The demo has three floors, so floor switching is shown.
- **Check promotions:** only active promotions are listed; expired ones disappear on their own.
- **Contact the store:** one tap to call or open the store's Telegram.

Out of scope for the first version: Telegram bot and Mini App, store-owner accounts, online payments and marketplace. See [PRD](docs/PRD.md).

---

# Part 2: for engineers

## How it fits together

- **Frontend** (`frontend/`, Next.js on Vercel): pages rendered on the server and cached (ISR); the browser never calls the backend directly.
- **Backend** (`backend/`, Django + Django REST Framework on Railway): read-only public API plus the Django admin for content.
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
- Admin: http://localhost:8011/admin/ (create a user with `docker compose exec backend python manage.py createsuperuser`)
- Frontend: http://localhost:3000 (opens /uz or /ru by browser language): home, store list with search and filters, store pages, floor map (3 floors, red pin, zoom), 3D shop picker demo at /uz/3d (synthetic: one long 3-storey building of 4 blocks with shop fronts and sign boards; day/night, shadows, a living plaza, furnished shop interiors when a floor is opened; quality adapts to the device; list fallback without WebGL), promotions, about
- Frontend tests: `docker compose exec frontend npm test`; backend tests: `docker compose exec backend python manage.py test`
- API docs (Swagger UI): http://localhost:8011/api/docs/ (open to everyone only in local development; in production only staff after logging in at `/admin/`).
- Demo data: `docker compose exec backend python manage.py seed_demo`
- Optional `REVALIDATE_SECRET` in `.env`: then an admin save rebuilds the site's pages at once (otherwise within 60 s). Admin login allows 10 attempts per IP in 15 minutes; the public API allows 120 requests per minute.

## Deploy

See [docs/DEPLOY.md](docs/DEPLOY.md) (written in Stage 5, includes rollback).

## Docs

[PRD](docs/PRD.md) · [Architecture](docs/ARCHITECTURE.md) · [Stages](docs/STAGES.md) · [Decisions](docs/decisions.md) · [Research](docs/RESEARCH.md) · [Changelog](CHANGELOG.md) · [What I learned](PORTFOLIO.md)

<sub>Built with the Mohirdev end-to-end template, see [guide/README.md](guide/README.md).</sub>
