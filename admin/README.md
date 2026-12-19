# Staff panel: short guide

The staff panel (`admin/`, Next.js) is where the mall's staff keep the site and the Telegram bot up to date.
It runs at http://localhost:3001 locally and talks only to the Django API at `/api/admin/` (session cookie,
CSRF and a two-factor code). The panel hides menus by role; the server checks every request again
(`backend/adminapi/permissions.py`), so a hidden button is never the only protection.

## Who sees what

| Section | Superadmin | Content manager | Analyst |
|---|---|---|---|
| Home (dashboard) | all cards | active promotions, changes waiting | page views, searches, store views, phone and Telegram clicks |
| Stores (add, edit, photos, hide, CSV/Excel import) | yes | yes | — |
| Moderation (tenant changes: approve or reject with a reason) | yes | yes | — |
| Promotions | yes | yes | — |
| Floors and map (upload an SVG plan, link zones to stores) | yes | yes | — |
| Categories (add, rename, reorder; no delete) | yes | yes | — |
| Content (mall info, about text, video link, privacy policy text, home banners) | yes | yes | — |
| Tenants (bot codes for store owners, switch a tenant off) | yes | yes | — |
| Users (staff accounts and roles) | yes | — | — |
| Analytics (per day, week or month; CSV export) | yes | — | yes |
| Audit (who changed what: old → new) | yes | yes | — |

Tenants (store owners) do not use this panel: they work in the Telegram bot, and the Django `/admin/`
cabinet shows them only their own store. Roles and their permissions live in `backend/accounts/roles.py`.

## First login

1. The superadmin creates the account in **Users** and gives the person their login and password.
2. On the first login the panel shows a QR code: scan it with an authenticator app (Google Authenticator,
   Microsoft Authenticator, Aegis…) and type the 6-digit code.
3. The panel then shows 10 recovery codes once. Keep them on paper; each works one time if the phone is lost.
4. Every later login asks for the password and a fresh code from the app. A session lasts 8 hours.
5. To change your own password or get new recovery codes, click your name in the top bar (**My account**).
   New codes replace the old ones and are shown once. Changing the password ends your sessions on other devices.

The Django admin at `/admin/` is not for daily work: it opens only for a superadmin with a two-factor code,
and for tenants (their store cabinet). Content managers and analysts are sent to this panel.

## Everyday tasks

- **Add or edit a store:** Stores → Add store (or a row). Name, slug and at least one category are required;
  a store stays hidden from the site until "Saytda koʻrsatilsin" (shown on the site) is ticked. Photos are uploaded on the store's
  page after the first save; the first photo becomes the card picture on the site.
- **Many stores at once:** Stores → Import from file. Download the empty template, fill it in Excel, save as
  CSV UTF-8 or .xlsx, press *Check*. Nothing is saved until the table shows no errors and you press *Save*;
  then all rows are saved together and each one goes into the audit log. An empty cell leaves the field
  as it is.
- **Approve a tenant's change:** Moderation → open the row, compare old and new, approve, or reject with a
  reason (the tenant sees the reason in the bot's list of their requests).
- **Promotions:** Promotions → Add. Dates decide when it shows; a banner image is optional.
- **Floor plan:** Floors and map → a floor → upload the SVG plan (unsafe parts such as scripts are removed on
  upload), then link each zone to a store.
- **Home banners and texts:** Content. A banner shows only while it is published and inside its dates.
  The privacy policy fields stay empty until the mall gives its own text; while empty, the site has no
  privacy page and no link to it.
- **Reports:** Analytics → pick day, week or month and a channel (site, Mini App, bot) → *Download CSV*.
  "Page views" count opened pages, not people and not mall visitors: no cookie or id is stored.
- **DEMO label:** stores, promotions and mall info created by `manage.py seed_demo` carry a DEMO label
  (and the top bar shows DEMO) because they are invented. Staff cannot remove the label; it goes away when the
  demo records are deleted and real ones are entered.

## Develop

```bash
docker compose up -d admin            # http://localhost:3001
docker compose exec admin npm test    # vitest
docker compose exec admin npx tsc --noEmit
docker compose restart admin          # the container does not hot-reload code changes
```

If the brand tokens change: `cp frontend/app/tokens.css admin/app/brand-tokens.css` (a test checks the copy).
The design system page is at `/uz/design-system` (DEMO data).
