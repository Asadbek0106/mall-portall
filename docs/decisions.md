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

## 2026-12-29 — Other pages take the home page's look; layout and behaviour stay
Source: developer, 2026-12-29 ("faqat koʻrinishni bir xil qil. Sahifalarni qayta qurma").
Why: one visitor sees one site. Changed: the main button is yellow everywhere (`.button`), promotion cards have one style on three pages, emoji are SVG icons, the chosen store on the map is brand yellow with a navy edge (14.3:1 against the other stores; it was pale yellow with a thin red line). The pin stays red: the client asked for it and the page's text says so. Blocks, floors and filters that are chosen stay navy, so yellow means "do this" and navy means "chosen".
`.button` is also used in the tenants' cabinet (/cabinet), so its buttons turned yellow too.
Rejected: a yellow button only on the five pages (two kinds of main button on one site); a new colour for the chosen store.
Revisit when: a page needs two main actions side by side.

## 2026-12-28 — Home page after the mockup: building hero, category bar, stores beside promotions, services that exist
Source: developer, 2026-12-28 (mockup, own hero picture, "3- bosqichni boshla").
Supersedes on the home page: the escalator hero and the category cards with photos (both 2026-12-26).
Why: this is the mockup's order. The search stays large in the hero, because finding a store is the site's main task. Text on the picture: the shade was set by measuring the real pixels under each text line at 11 widths in uz and ru; the lowest contrast is 5.4:1 (the first version had 2.7:1 at 1024 px). On phones the text stands on plain navy and the building below it, uncovered.
The page does not call the six stores "popular" (the mockup says "Eng mashhur brendlar"): the site has no public popularity data, so lib/homeStores.ts takes them in turn from every category. Services are only what the portal has: map, 3D, Telegram bot.
"Bizga keling" is gone: hours, call and address are in the hero, and the footer right below has the full contacts.
Rejected: a slider and a video button (no video; a slider slows the first screen); 100vw for the full-width hero (counts the scrollbar, the text stood 8px off the logo); hiding that overflow on body.
Revisit when: stores have logos or photos, or the analytics can give a public "popular" list.

## 2026-12-28 — Navy header and footer, light page between them; the phone menu opens from a button
Source: developer, 2026-12-28 (chose "B: rasmdagidek" from two rendered previews; the other was a dark navy page everywhere).
Why: this is how the mockup looks, and stores, prices and the map stay easy to read on light. The header is one 72px row at 320–1280 px (before: two rows). Below 900px the menu is a button with a named state, closed by Esc, a tap outside or moving to a page; the old sideways-scrolling row hid "About us" on phones. Contacts, address and hours in the footer come from the staff panel; an empty field has no line.
Brand: an own SVG mark (bag with an "A", components/Logo.tsx and app/icon.svg) and the name "Asadbek Mall" in the site texts and page titles. The bot and the structured data (JSON-LD) take the name from the database: the developer changes it in the live panel. The panel's own name and icon shape did not change ("faqat ranglar").
Not added (not in the site's data or functions): sign-in, registration, newsletter, e-mail, social networks, "Services" and "Contacts" pages.
Rejected: <details> for the menu (cannot stay open on computers without a second copy of the list); a sticky header (nobody asked, and it takes 72px of a phone screen).
Revisit when: the menu gets more than 7 items, or tenants in the Mini App complain that "Kabinet" is now one tap deeper.

## 2026-12-28 — Montserrat Bold for the site's headings and brand; body text and the panel keep system fonts
Source: developer, 2026-12-28 ("rasmdagi shrift yaxshi", then "1-bosqichni boshla" on the Montserrat proposal).
Partly supersedes "No web fonts" of 2026-12-26: the site loads one weight again, for headings only.
Why: the exact font of the mockup is unknown; Montserrat looks close, is free (SIL OFL) and has Cyrillic. Two self-hosted files: latin 18.8 KB (oʻ/gʻ included), cyrillic 11.2 KB, which the browser loads only on pages with Cyrillic. The fallback is Arial Bold with size-adjust 110% (measured on our own headings: uz 1.09, ru 1.11), so the text hardly moves when the font arrives.
Rejected: Montserrat for all text (more weights, more KB, no gain for reading); next/font/google (the build would depend on Google's server); Montserrat in the panel (developer: only the colours change there).
Revisit when: mobile Lighthouse on /uz falls below 91 (96 before) in the final check, or the client gives a brand font.

## 2026-12-28 — Navy and yellow palette replaces "warm premium", in the site and the panel
Source: developer, 2026-12-28 (mockup picture; "2. ha roziman", panel "faqat ranglar o'zgaradi").
Supersedes "Design direction A (warm premium)" of 2026-12-15.
Why: the developer wants the look of the mockup. Navy (#12307A) is the working colour on light pages: links, buttons, focus, 11.3:1 on the page. Yellow (#FFC420) is 1.6:1 on white, so it is never text on a light background: only decoration, and buttons with navy text (11.6:1) on dark areas. 44 colour pairs (light and dark) were calculated: every text pair >= 4.5:1, borders and the map pin >= 3:1. Only tokens.css and a few hard-coded colours changed; the 3D model keeps its own colours, its controls follow the new palette.
Rejected: yellow links or yellow buttons on white pages (unreadable or weak edges); a separate palette for the panel (two brands to keep in step).
Not copied from the mockup, agreed with the developer: real brand names, sign-in and registration, newsletter, delivery and parking claims, slider and video (no such data or function).
Revisit when: the client gives a brand book.

## 2026-12-26 — Store page checks the slug against the cached store list before asking the backend
Source: developer, 2026-12-26 (OPEN_QUESTIONS #59, independent review 2026-12-23 A2).
Why: every made-up /stores/<slug> cost one uncached backend call from the site server's single address, so a few hundred a minute could use up the 600/min limit for all page rebuilds. The page and generateMetadata now look the slug up in /api/stores, the same cached request as the stores page. Production build, 50 made-up slugs: backend calls for them 50 → 0 (all 404), a real store still 200. If the list cannot be read, the page shows the error notice as before, never a 404. A newly published store: 404 until the save triggers /api/revalidate, then 200 at once (checked with a temporary store in the local database, removed afterwards); without REVALIDATE_SECRET it appears within 60 s, like on the stores page.
Rejected: a separate limit for the site server with a secret header, and keeping the last good page on 429 (developer: later, #59).
Revisit when: there are so many stores that the list is heavy to fetch, or a store must open before revalidation.

## 2026-12-26 — Panel sends the visitor's address only on Vercel
Source: developer, 2026-12-26 (OPEN_QUESTIONS #63, review 2026-12-23 B2).
Why: Vercel writes X-Forwarded-For itself; a self-hosted Next (Docker prod target, compose) keeps whatever the caller sent, and the panel would sign that address with the secret, giving an attacker a new login counter per try. VERCEL is set by Vercel at build and run time (vercel.com/docs/environment-variables/system-environment-variables, checked 2026-12-26). Elsewhere neither header is sent, so the login limit is shared but cannot be cheated.
Rejected: only a warning in the docs (one wrong env value would remove the limit); trusting a configurable list of proxies (more settings for a case we do not have).
Revisit when: the panel moves off Vercel; then read the visitor address the new host guarantees.

## 2026-12-26 — Panel proxy runs for /api/ and /media/ in any letter case, before the language redirect
Source: developer, 2026-12-26 (independent review of 2026-12-23, #1: "/api/ADMIN/auth/login" skips the matcher but reaches the rewrite).
Why: Next's rewrites ignore letter case, its middleware matchers do not. 1.13.3 already covered /api/ADMIN/; /API/admin/ was saved only by the language redirect, and /media/..%2Fapi/admin/auth/login reached Django without the visitor's address (Django then refused it with 400, so it was not a bypass). Probed 30 path forms against a production build with a stand-in backend: before, that one path arrived without the address; after, every request that reaches the backend carries the address and the secret, and pages, the "/" redirect and static files still work. admin/lib/proxy.test.ts checks the matcher and proxy() with these paths.
Rejected: matching only the login paths (a new path or letter case would slip through again); running the proxy for every request including static files (needless work).
Revisit when: the panel gets another rewrite to Django, or Vercel's edge is found to route differently (check /API/admin/auth/login on the deployed panel).

## 2026-12-26 — "About us" counts blocks, floors of the mall and stores; no block count for a one-block mall
Source: developer, 2026-12-26 ("12 ta qavat" o'rniga "4 ta blok", "3 qavat", "60 ta do'kon").
Why: the page counted floor plans (4 blocks x 3 = 12) and called them floors. lib/place.ts mallStats counts distinct blocks and distinct floor numbers.
Rejected: "3 floors in each block" as fixed text (wrong as soon as a block has a different number of floors); showing "1 block" (says nothing to a visitor).
Revisit when: blocks have different numbers of floors (then say "up to N floors").

## 2026-12-26 — seed_demo takes goods words from backend/catalog/demo_goods.csv and stops when a store has none
Source: developer, 2026-12-26 ("seed_demo tovar so'zlarini yangi ro'yxatdan olsin, kategoriya nomiga qaytarmasin").
Why: search finds stores by their goods; the category name as goods hid 60 stores from searches like "krossovka". The file has the same columns as the store import file, so seeding and importing give the same words (checked: identical to the developer's import file). A missing store raises CommandError inside the transaction, so nothing is half-written.
Rejected: goods inside demo_mall.json (that file is generated from the 3D data and must not be edited by hand); falling back to the category name (the bug itself).
Revisit when: the demo stores change in the 3D data (add their goods to the CSV first).

## 2026-12-26 — No web fonts: Inter and Lora removed from the site and the panel; system fonts stay
Source: developer, 2026-12-26 ("Inter va Lora'ni olib tashla, tizim shriftlari qoladi (2026-12-16 qarori)").
Supersedes "Preload only the latin subset of Inter and Lora" below. Keeps "System fonts stay" from 2026-12-16.
Why: tokens.css (and the panel's copy brand-tokens.css) set --font-sans/--font-serif to system fonts, so both fonts were downloaded but never drawn. Before removing them: nothing else used them (the 3D sign text reads the body's computed font, which is the system stack; other 3D labels say sans-serif). After: 14 full-page screenshots of the production builds (/uz, /ru, /uz/stores, /uz/map, /uz/3d and the panel's login in uz/ru, phone 375 px at 2x and computer 1280 px) are pixel-identical to the ones before; the WebGL 3D scene looks the same in the in-app browser. Mobile Lighthouse (3 runs, median): fonts 85 → 0 KB, /uz 93 → 96, /ru 92 → 96, LCP 3.3 → 2.7/2.8 s, CLS 0.
og.jpg keeps Lora: the text is part of the picture, no font is loaded for it.
Rejected: wiring tokens.css to Inter and Lora (a design change nobody asked for, and the Cyrillic files would load on /ru).
Revisit when: the client gives a brand font; then load only that font, latin subset preloaded, and check which font Chrome draws.

## 2026-12-26 — Preload only the latin subset of Inter and Lora
Source: developer, 2026-12-26 (option A after the speed check).
Why: with photos on the home page, mobile Lighthouse (production build, 3 runs, median) fell from 92 to 86–87 and LCP rose to 4.1 s: the hero photo (78 KB) downloaded together with six preloaded font files (228 KB) on slow 4G. Page text has no latin-ext characters (oʻ/gʻ use U+02BB, which is in latin) and /uz has no Cyrillic. Preloading only latin: fonts 229 → 85 KB, /uz 93, /ru 92, LCP 3.3 s, CLS 0. The other subsets stay in the CSS and load only when text needs them.
Found while checking: tokens.css has set --font-sans/--font-serif to system fonts since 2026-12-16, so Inter and Lora are downloaded but never drawn (Chrome's own font report shows system fonts on /uz and /ru). Not changed here (developer: no more speed changes); OPEN_QUESTIONS #58.
Rejected: preload: false (smallest download, but any later switch to the web fonts would show a visible font swap); per-language font instances (more code for 40 KB).
Revisit when: #58 is decided.

## 2026-12-26 — Category photos: 480x360 on phones, 800x600 on computers (srcset + sizes)
Source: developer, 2026-12-26.
Why: phone cards are about 165 px wide. sizes="(max-width: 599px) 160px, 800px" makes even a 3x phone pick the 480w file (checked at 2x and 3x in Chromium), and computers always take 800w. Phone image bytes 317 → 186 KB.
Rejected: honest sizes for computers (a 1x screen would take the 480 file; the developer wants 800 there); one 800 file everywhere (240 KB on a phone below the first screen).
Revisit when: the card layout changes width.

## 2026-12-26 — Hero photo: two files in <picture>, two preloads with opposite media, plain <img>
Source: developer, 2026-12-26 (photos chosen by the developer, docs/IMAGES.md).
Why: phones get an 800x960 crop (78 KB), wider screens the 1920 photo (233 KB); <picture> plus preloads with media "(max-width: 599px)" / "(min-width: 600px)" mean each screen downloads exactly one file (checked in the network list on phone and computer). The preload cut the wait before the photo from 382 to 141 ms. A CSS shade (rgb(28 20 14) at 0.72 on phones, 0.86 → 0.35 left to right on wider screens) keeps the text at least 5.49:1 over the brightest pixel under it (measured from the real layout). The files are pre-compressed with Pillow, so plain <img> with width/height is enough.
Rejected: next/image (uses Vercel's image quota for files that are already sized); baking the shade into the photo (cannot be tuned, and the phone and computer shades differ).
Revisit when: the mall sends its own photos or the drone video (OPEN_QUESTIONS #48).

## 2026-12-26 — Promotion "N days left" and hiding ended promotions happen in the browser; dates are written on the server
Source: developer, 2026-12-26 ("3 kun qoldi" only within 7 days, "Bugun tugaydi" on the last day; an ended promotion disappears, and the home section with it).
Why: pages are cached (ISR), so a server-written "3 kun qoldi" or a promotion that ended overnight would stay on screen. useNow() is null on the server and in the first browser render, then the cards update every minute. Days are counted in Tashkent's calendar. The period text ("18-dekabr – 29-dekabr") is made on the server: Chrome has no Uzbek month names and wrote "M12 18" when the card was drawn in the browser.
Rejected: rendering every request on the server (slower, more load); showing "N days left" for any length (the developer limited it to 7 days).
Revisit when: promotions get start/end times shown by the hour.

## 2026-12-26 — One mall with blocks: "Blok"/"Блок" everywhere outside the 3D demo, in the site and the bot
Source: developer, 2026-12-26 ("bitta savdo markazi, ichida bloklar bor").
Why: the client has one shopping centre; "4 bino / 4 корпуса" read like four separate places. Home and About texts, the store page, the map and the bot (answer to "about", store buttons, map title) now say block. Tests check that no site text outside demo3d and no bot text says bino/корпус/здание. The 3D demo keeps its own wording (developer: do not touch it).
Rejected: "Корпус" in Russian (the stores filter said Корпус while Uzbek said Blok).
Revisit when: the client names the parts of the mall differently.

## 2026-12-26 — Phone store card: the map link sits in the card's bottom-right corner
Source: developer, 2026-12-26 ("Xaritada" stays as text, the card gets lower, tap target at least 44 px).
Why: a separate row added 44 px to every card. The link is still a separate link (never inside the store link), positioned absolutely; the last text line keeps 88 px free so text never runs under it. Average card height on a 375 px phone ~160 → ~145 px.
Rejected: an icon-only pin (saves ~20 px more, but the developer wants the word).
Revisit when: the card shows more lines.

## 2026-12-26 — The store list opens with all stores; search and category buttons first, the block is a small filter
Supersedes "2026-12-17 — The store list opens with the 4 blocks". Why: the developer found that choosing "all categories" showed 0 stores, because the list waited for a filter; on a 375x812 phone the first result also began at 859 px, below the screen. Now all 60 stores show at once in the order search, category buttons, floor buttons, block select, results, and the first store sits at 441-583 px. Old `?building=B` links still work; an unknown block is ignored; the block select is hidden when there is one block.
Rejected: keeping the block cards above the list (they push the results off the screen); a select for categories (two taps, and the choices are hidden).
Revisit when: there are so many stores that one long list is slow or tiring, or categories no longer fit a sideways row.

## 2026-12-26 — "Open / closed" badge in the store list, only when the working hours are one range for every day
Changes the 2026-12-16 choice not to show "open now" on the site (hours are free text). Why: the developer asked for it, and all 60 stores use the form "Har kuni 10:00-22:00". lib/hours.ts reads only that form; any other text gives no badge, because a wrong "open" sends a visitor to a closed door. The time is Tashkent time, computed in the browser and renewed every minute and on return to the tab, so a cached page cannot show an old state; hours past midnight (08:00-01:00) work.
Rejected: computing on the server (the page is cached); guessing from longer texts such as "Du-Ju" or two ranges.
Known limit: holidays and unplanned closing are not known.
Revisit when: stores get different hours per day (then store hours as data, not text).

## 2026-12-26 — Search matches the start of words, whole words first; "oyoq kiyim" means footwear
Why: with real goods words, matching anywhere in the text gave wrong stores: "etik" (boots) found 15 of 60 stores, 12 of them only through "kosmetika"; "lak" found 11 instead of 1. Now a query word must start a word, and whole-word matches come first ("sham" shows the candle store before the shampoos). Russian words also match in Latin letters ("obuv"), a name may be written as one word ("bahortech"), and a 3-letter word may have one typo only next to a word written exactly ("bahor teh"). "oyoq", alone or followed by the start or a form of "kiyim", is read as "poyabzal". On the 60 local stores the site and the bot gave the same stores in the same order for 942 queries.
Rejected: adding "oyoq kiyim" to the category name (then "kiyim" would also find shoe stores); a synonym table in the database (one case so far); one search on the server for both (a request per keystroke, see 2026-12-15).
Known limit: the middle of a word is no longer found ("fon" does not find "telefon"). "oyoq" depends on the category being called "Poyabzal", and hides goods that start with "oyoq" when typed alone.
Revisit when: the not-found report shows more synonyms like this, or the footwear category is renamed.

## 2026-12-23 — The panel's server tells Django the visitor's address, proved by a shared secret
Why: live check of 1.13.2: with our own address blocked on the direct API (429), the same request through the panel was still accepted (403, not 429), so Railway sees Vercel's address there and everyone using the panel shares one counter: ten junk tries lock out the whole staff for 15 minutes. admin/proxy.ts now adds the visitor's address and PANEL_PROXY_SECRET to every API request; Django believes the address only with the right secret. A second independent review (2026-12-23) found that /api/ADMIN/... skipped a narrower rule; fixed before release. This supersedes the "known limit" in the entry below.
Rejected: trusting Vercel's own address headers (a direct caller could write them); Vercel's outgoing address list (not found documented for our plan); counting per user name (anyone who knows a login could lock that person out).
Revisit when: the panel moves to the same host as the backend, or the secret leaks (put a new value on both sides).

## 2026-12-23 — Rate limits count visitors by X-Real-IP on Railway; public reads 600/min
Why: live check of 1.13.1: 200 of 200 direct reads passed a limit of 120/min, and 17 of 17 direct POSTs to a login-limited address passed a limit of 10 per 15 min, while the same address through the panel answered 429. So neither X-Forwarded-For nor the peer address identified a visitor there (which of the two production used is not visible from outside). Railway's docs name X-Real-IP as the client's address, and its staff say the edge replaces a value sent by the client. The header is trusted only when RAILWAY_ENVIRONMENT_NAME exists or CLIENT_IP_HEADER is set; elsewhere a client could write it. 600/min, because pages are built by the Next.js server from a shared address and a rebuild asks for about 60 stores at once.
Rejected: NUM_PROXIES=2 (Railway staff: the number of hops is not fixed); trusting a header from Vercel (anyone calling the API directly could fake it).
Independent review (fresh agent, 2026-12-23): also found the 5-minute window (cache.incr resets the timeout) and the 300-row cache limit, both fixed here; it advised against shipping until the shared panel counter below is fixed too. Shipping anyway is recommended: the live version has the same shared counter and, on direct calls, no limit at all.
Known limit: panel logins reach the API from Vercel's addresses, so staff behind the same Vercel address share the 10 tries. That can lock staff out for 15 minutes, never let a guesser in.
Revisit when: the backend leaves Railway (set CLIENT_IP_HEADER or NUM_PROXIES for the new host and repeat the live check in docs/DEPLOY.md), or staff get locked out by other people's tries.

## 2026-12-23 — 3D: no attempt on software rendering, still objects drawn as plain instanced meshes
Why: live Lighthouse gave /uz/3d 48 (TBT 16.9 s, CLS 0.177). Reproduced locally with a production build, 4x CPU throttling and Chrome's software renderer: the page tried high, medium and low quality for about 15 s, then fell back to the list and jumped (the same CLS, 0.177). Blocking time after the fix (one run each): 3832 → 311 ms without a graphics card, 2232 and 2618 → 1267 ms with one. drei's Instances recomputed ~700 matrices per frame for objects that never move.
Rejected: loading 3D only after a tap (hides the main feature from phones that can draw it); lowering the quality for every phone (does not remove the freeze, makes good phones look worse).
Revisit when: a real mid-range phone still stutters, or a browser reports a software renderer on a device that has a graphics card.

## 2026-12-22 — GitHub Actions runs the tests; Railway and Vercel wait for it
Why: AGENTS.md section 7 says a deploy must not go out when tests fail, and until now every push to main was deployed untested. Both hosts can wait for GitHub checks on their own (Railway "Wait for CI", Vercel "Deployment Checks"), so the workflow only runs checks and holds no deploy keys. It uses a real PostgreSQL 17, like production.
Rejected: deploying from the workflow with the Railway and Vercel command line tools (two more secrets to store and rotate); a git pre-push hook (runs only on one computer and can be skipped).
Revisit when: the free GitHub allowance for a private repository runs out, or Vercel's plan does not offer Deployment Checks.

## 2026-12-22 — The bot sends each decision to the tenant who made the request
Why: the developer asked for it; until now the tenant had to open the request list to learn the result. The call sits in review.approve/reject, the one place both the staff panel and /admin/ go through. It runs after the decision is committed, in one background thread per process, because a new Telegram connection took 2–25 s from our container (2026-12-17) and staff must not wait for it. ASSUMPTION: only the account that sent the request is told, and only while it is linked to that store; other accounts of the same store see the result in the list.
Rejected: sending inside the request (slow, and a Telegram error would look like a failed decision); a task queue such as Celery (a worker and a broker for a few messages a day); messaging everyone linked to the store (not asked).
Revisit when: messages get lost often (they are logged, not retried), or a store has several people who all need to know.

## 2026-12-22 — Price changes are announced as news with a per-user "seen" mark
Why: the developer asked for a notice for any request that needs one. All tenant requests are bot.Submission rows of six kinds; five wait for approval and were announced since 1.11.0, only product_price (applied at once, PRD U9) was silent. Nobody decides on it, so nothing would ever remove it from a counter: bot.NewsSeen keeps the newest one each staff member has looked at, and opening "Tasdiqsiz kuchga kirgan" moves it. A test goes through every Submission kind, so a new kind cannot be forgotten.
Rejected: counting prices together with the waiting requests (the number would mix work to do with news); a mark in the browser's localStorage (the notice would come back on another computer); asking for approval of prices (changes PRD U9, not asked).
Revisit when: tenants change prices so often that the notice becomes noise.

## 2026-12-22 — The panel polls for new requests every 30 seconds; polling is not activity
Why: the developer wants a new tenant request to be visible without opening Moderatsiya. One small request (a count and the newest item) every 30 s from visible tabs only is enough for a few staff members and needs no new service. SESSION_SAVE_EVERY_REQUEST would let this background call extend the 8-hour idle session forever on an unattended open panel, so config/sessions.py skips saving for this one path.
Rejected: WebSocket or server-sent events (an ASGI server and a message broker for a few users; the Vercel proxy in between); refreshing only on page change (nothing appears while staff look at one page); a Telegram message or e-mail to staff (not asked; needs staff accounts linked to the bot).
Revisit when: staff must be told while the panel is closed, or many people keep the panel open.

## 2026-12-22 — The tenant cabinet lives in the Telegram Mini App; /admin/ is superadmin-only (developer's decision)
Why: the developer asked for the move, which completes the plan of 2026-12-18 (OPEN_QUESTIONS #44, #45). The tenant is identified by Telegram's signed launch data plus the store link made with the one-time bot code, so there is no password to choose, send, steal or reset. The signature is checked on every request, nothing is kept in a cookie, and unlinking the account in the staff panel closes the cabinet on the next call. The rules did not change: own store only, changes wait for approval, only a price applies at once, no rename or delete. The bot's own tenant dialogs stay as they are. Supersedes "tenant with a password until the Mini App" (2026-12-19), "tenant cabinet inside the Django admin" (2026-12-18) and "a tenant cabinet in the Mini App (developer: not now)" (2026-12-17).
Rejected: login and password inside the Mini App (a second credential for a person Telegram already identifies); exchanging the signed data for our own session token (another secret to store and revoke; the per-request check costs one HMAC and one query); deleting the old tenant logins (real rows in the production database: they stay, read-only, and their group keeps them out of the staff panel).
Revisit when: tenants need to work outside Telegram, one person must manage several stores, or the 24-hour limit of the launch data is too long for the stakeholder.

## 2026-12-22 — One mall stays; no mall foreign key for now (developer's decision)
Why: the developer first asked for stores linked to a mall by a foreign key (so a second mall is easy to add), then withdrew it the same day: little time, the client asked for an MVP, and the one-mall design is enough for it. No code was changed. MallInfo stays a single row; stores belong to the mall through zone → floor → building.
Rejected: multi-mall now. Options discussed (not built): MallInfo becomes the mall model with Store.mall and Building.mall foreign keys; one public site deployment per mall (MALL_SLUG); staff bound to one mall, superadmin switches malls in the panel's top bar.
Revisit when: the client asks for a second mall.

## 2026-12-21 — Uploaded files on a Railway volume, served by Django (developer's decision)
Why: the developer chose Railway for now and a bigger server later (2026-12-21). A volume needs no new service or package; Django serves `/media/` itself when `SERVE_MEDIA=true` (tested: files under MEDIA_ROOT only, `..` paths refused). Railway facts (docs.railway.com/reference/volumes, guides/volumes, read 2026-12-21): volumes are mounted as root, so an image with a non-root user needs `RAILWAY_RUN_UID=0`; size 0.5 GB on Free/Trial, 5 GB on Hobby; no replicas with a volume and a short downtime on each redeploy; not mounted at build or pre-deploy time.
Rejected: Cloudflare R2 (another account and two packages, django-storages and boto3; better at scale); keeping files in the container (lost on every redeploy).
Revisit when: moving to the bigger server, files pass ~0.4 GB, or the redeploy downtime matters (then object storage or a CDN).
Trade-off accepted: with `RAILWAY_RUN_UID=0` the backend process runs as root on Railway, which undoes the `appuser` hardening of the Dockerfile there.

## 2026-12-21 — Phase 4 closed with listed leftovers; Phase 5 (deploy) starts (developer's decision)
Why: the developer asked (2026-12-21) to move to deploy if the remaining gaps do not block it. Checked: none of them stops the site or the panel from running. Stage 14 rest (design critique, contrast, error/empty/long text states), Stage 15 rest (testing-strategy note, component tests), OPEN_QUESTIONS #52 (first staff login) and the M1 user test / screen reader pass stay open in TODOS. Recorded as the developer's override of "finish every stage before the next phase" (AGENTS.md precedence).
Not blocking but limiting: until file storage is decided (#46), files uploaded in the panel are not served in production (DEBUG=false); demo plans come from frontend/public/maps and still work.
Rejected: finishing Stage 14/15 first (the developer chose deploy).
Revisit when: the live demo shows a problem in the panel's states or contrast; before handing the project to the client.

## 2026-12-20 — Rate-limit counters in a database cache table, no per-username lockout
Why: with LocMemCache each of the 2 gunicorn workers counted alone (about 20 login tries instead of 10) and a restart reset the count (independent review 2026-12-19). Django's DatabaseCache is shared by all workers, survives restarts and needs no new service; the table comes from a migration (accounts/0002_cache_table.py), so a deploy only runs `migrate`. Traffic is one mall, so one extra query per throttled request is acceptable.
Rejected: Redis (a new paid or extra service on Railway for a demo); a per-username counter (would let anyone lock a known staff member out with 10 wrong tries; TOTP already stops a guessed password).
Revisit when: the backend runs on more than one machine with heavy traffic (then Redis), or a guessed password without TOTP becomes a real risk (tenants in /admin/ log in with a password only).

## 2026-12-20 — HTTPS redirect and HSTS start at one hour; CSP without script rules
Why: `check --deploy` flagged W004/W008. HSTS cannot be withdrawn quickly once browsers cache it, so it starts at 3600 s (HSTS_SECONDS) as Django's docs advise and is raised to a year after the live site is checked (docs/DEPLOY.md). includeSubDomains/preload stay off until the domain is known (OPEN_QUESTIONS #15); their checks are silenced with that reason. The content security policy only sets object-src, base-uri, form-action (and frame-ancestors 'none' in the panel): Next.js inline scripts would need a nonce for script-src.
Rejected: a year of HSTS at once (a mistake would lock browsers to https for a year); a full script-src policy (needs per-request nonces in both Next apps; larger change); X-Frame-Options on the public site (it runs as a Telegram Mini App; framing must be checked inside Telegram first).
Revisit when: the live domain is ours and works over https (raise HSTS, consider includeSubDomains), or Next.js nonce support is added for a full CSP.

## 2026-12-20 — Floor plans upload only through the staff panel; recovery codes need the password
Why: the independent review (2026-12-19) found that Django /admin/ accepted a raw SVG plan that the public map renders as markup, bypassing clean_svg; the panel already cleans it, so the field is read-only in /admin/. New recovery codes replace the second factor, so an unattended open session must not be enough: the request carries the password, and both in-session password checks share a rate limit.
Rejected: running clean_svg in a model validator too (two upload paths to keep in sync for one superadmin); renewing codes with a TOTP code instead of the password (a lost phone is the usual reason to renew).
Revisit when: tenants or other roles get a reason to upload plans in /admin/.

## 2026-12-19 — Demo records carry a non-editable is_demo flag set only by seed_demo
Why: PRD A9 says invented data is labelled DEMO in the staff panel. A flag on Store, Promotion and MallInfo (editable=False, read-only in the API) is set by `manage.py seed_demo` and never by the panel, so staff cannot hide that a record is invented; an edited demo record stays DEMO because its origin is still invented. `/api/admin/auth/me` returns `demo_data` so the topbar and dashboard warn while any demo record exists.
Rejected: guessing from names or phone patterns (fragile, could mark real shops); a global "demo mode" setting (cannot tell demo rows from real rows once staff add real ones); letting staff clear the flag (the label would stop meaning "invented").
Revisit when: real data replaces the demo set (delete the demo rows, the label disappears with them) or the stakeholder wants a "mark as real" action.

## 2026-12-19 — Password rule failures reach the panel as codes, translated in the admin app
Why: Django's validator messages came out in English ("This password is too common."); Django's own uz locale does not translate them (checked in the backend container with gettext), and the panel language lives in the URL, not in Accept-Language. The API now returns codes (`password_too_short:8`, `password_too_common`, `password_entirely_numeric`, `password_too_similar:<field>`, `wrong_old_password`, `password_required`), and admin/lib/passwordErrors.ts turns them into uz/ru text, the same pattern as login errors and the store import cell errors. Unknown validator codes fall back to Django's message so nothing is hidden.
Rejected: LocaleMiddleware plus our own uz .po file for Django's strings (a second translation system next to the panel's messages/*.json, and the API would need the page language on every request); showing Django's text as is (the developer reported it as a bug).
Revisit when: a new password validator is added to AUTH_PASSWORD_VALIDATORS (add its code to adminapi/passwords.py and both message files).

## 2026-12-19 — The staff panel login says why it failed (developer's override)
Why: the developer asked (2026-12-19) for the reason in the page language: unknown login, wrong password, blocked account, no panel access, wrong code, database unreachable, server down. Until now the code (adminapi/auth.py, with a test) gave one answer for a wrong password, an unknown login and a tenant, so nobody could learn which logins exist. This override is recorded per AGENTS.md (developer's instruction > rules).
Risk accepted: anyone can now check whether a login exists (user enumeration). Kept in place: 10 login POSTs per IP in 15 minutes (config/ratelimit.py), the TOTP second factor, "blocked" is only said after the right password.
Rejected: keeping one shared answer (the developer's explicit request); a shared answer for login/password but separate ones for database and server errors (offered as the safer middle ground; revisit if the developer wants it).
Revisit when: before the public deploy, in the security review of the login (TODOS: independent review before deploy).

## 2026-12-19 — Language switch in the staff panel is a full page load
Why: the language is the [lang] segment of the root layout. With next/link the switch re-rendered the root layout in the browser and React 19.3 warned "Encountered a script tag" for the theme script. next/script with strategy="beforeInteractive" (as the developer asked) did not stop it alone: in Next 16.5.3 an inline beforeInteractive script is still returned as a React <script> element (node_modules/next/dist/client/script.js). A plain <a> loads fresh server HTML, so the layout is never re-created client-side; next/script stays for the first paint.
Rejected: a static app/layout.tsx owning <html> (cannot read [lang] for the lang attribute without a request header trick); dropping the inline script (the page would flash the wrong theme).
Revisit when: Next.js renders inline beforeInteractive scripts outside React, or the panel gets a non-[lang] root layout.


## 2026-12-19 — Privacy policy: only the place for it; the page and footer link appear when the mall's text is entered
Why: gap review #8; TZ 7 asks for a privacy policy, but legal text must come from the mall or its lawyer (OPEN_QUESTIONS #12, #35, #51). An empty /privacy page or a placeholder text would look like a real policy.
Rejected: writing a draft policy (inventing legal commitments for the client); a page that says "coming soon".
Revisit when: the stakeholder sends the text, or asks for a consent checkbox in the bot.

## 2026-12-19 — Site visits are counted as page views, without any id
Why: TZ 3 asks for "sayt tashriflari". Counting unique visitors needs a cookie or an id per browser, which the analytics design ruled out (no personal data, Stage 9). A page view is one anonymous event per opened page (also client-side navigation), labelled in the panel as pages, not people and not mall visitors.
Rejected: unique visitors with a cookie (needs consent text, OPEN_QUESTIONS #51); a third-party counter (sends visitor data elsewhere).
Revisit when: the stakeholder wants unique visitors and accepts a consent banner.

## 2026-12-19 — JSON-LD without openingHours
Why: working hours are free text in two languages ("10:00–22:00", or longer sentences); schema.org wants "Mo-Su 10:00-22:00", and converting free text would be a guess that search engines then show as fact. Every other property comes straight from saved data and is left out when empty.
Rejected: parsing the text with a regex; a separate structured hours field (needs the stakeholder's real hours per day).
Revisit when: the panel gets structured opening hours.


## 2026-12-19 — Store import reads .xlsx with the standard library (zipfile + defusedxml), not openpyxl
Why: an .xlsx is a zip of XML files and the import needs only the text of the first sheet; defusedxml is already a dependency (SVG upload) and refuses XML bombs and external entities; the unzipped size is capped at 20 MB against zip bombs. On 2026-12-19 PyPI and Docker Hub were unreachable from this machine, so openpyxl 3.1.5 could not be installed or tested.
Rejected: openpyxl (the usual library, but a new dependency for ~60 lines of reading); asking staff to save CSV only (Excel in uz/ru locales saves CSV with ";" and often not UTF-8, which is why the CSV reader also accepts ";").
Revisit when: the import must read dates, formulas, several sheets or styled cells; then switch to openpyxl.

## 2026-12-19 — Store import is check-then-save, all rows or none
Why: gap review #6 asked for validate → preview → save; saving only the good rows would leave a half-imported list on the public site with no easy way to see which rows were missing. Each saved row goes through the same StoreSerializer as the form and writes one audit entry.
Rejected: saving good rows and reporting bad ones; a background job (1000 rows max, saves in well under a second).
Revisit when: files grow past 1000 rows or the stakeholder asks for partial imports.


## 2026-12-19 — Django /admin/: superadmin with a two-factor code, tenant with a password until the Mini App, others refused
Why: the gap review found that a content manager created in the panel could open /admin/ with a password alone (live check: login 302, store list 200), skipping the panel's two-factor check (TZ 7). This carries out the developer's decision of 2026-12-18: `accounts/admin_site.py` replaces the default admin site; superadmins pass django-otp's login (password, then pick the device and enter the code), an old password-only session no longer opens /admin/; content manager and analyst get a message that they work in the staff panel. The tenant keeps the password-only cabinet because its new place (Mini App) is not built yet.
Rejected: plain `OTPAdminSite` for everyone (locks tenants out: they have no devices and no setup page); trying every device of the user (django-otp removed it on purpose: it throttles devices that were not used).
Revisit when: the tenant cabinet moves to the Mini App — then /admin/ becomes superadmin-only.

## 2026-12-18 — Admin charts are hand-built SVG components, not a chart library
Why: the panel needs three kinds of figure only (column chart per measure, ranked bar list, one meter), all single-series; ~250 lines in `admin/components/Charts.tsx` give a hover and keyboard tooltip, a table view for each chart and the brand tokens in light and dark, with no new dependency in the bundle. Day buckets are zero-filled in Tashkent time (`lib/series.ts`, tested), so a quiet day shows as 0, not as a missing bar.
Rejected: Recharts / Chart.js (another dependency and its own styling to override for tokens and dark mode; canvas charts need extra work for keyboard and screen readers); a dual-axis "searches + views" chart (two scales mislead; one chart per measure instead).
Revisit when: the panel needs zoomable time series, many series, or maps of data — then a library pays for itself.

## 2026-12-18 — Admin pages load data in the browser (client components) through the same-origin proxy
Why: the session cookie is httpOnly and lives on the panel's own domain (3001 → /api/admin proxy), so the browser can call the API directly with the cookie and the CSRF header; every page needs the user's permissions (GET /me) anyway, and the data is private (no SEO, no caching), so server rendering would add a second auth path (forwarding cookies from the Next server) with no gain.
Rejected: server components fetching from Django with the forwarded cookie (two places that handle the session, harder CSRF); a token in localStorage (forbidden by the task: readable by any injected script).
Revisit when: a page becomes slow to first paint on phones, or pages need to be shared/printed without JavaScript.


## 2026-12-18 — Staff panel API: a separate `adminapi` app on the session cookie, permissions per action, audit in the same transaction
Why: the task asks for permissions checked only on the server, a session in an httpOnly cookie with CSRF, TOTP 2FA and an audit log of old -> new values. Every /api/admin/ view accepts only SessionAuthentication (Basic auth would skip the second factor) and needs a staff user who is not a tenant and whose session passed the code step (django-otp `is_verified()`). Model permissions come from accounts/roles.py unchanged (developer, 2026-12-18): extra actions name their own permission (approve -> change_submission), because DRF maps every POST to add_* and the content manager has no add_submission. Home banners use the mall-info permission and the audit log uses admin.view_logentry, so roles.py did not need new rows. Writes go through audit.record() inside the same transaction, so a change and its log entry exist together or not at all. Translated fields are exposed as the real columns (name_uz / name_ru) because the forms edit both languages. 45 tests, including a role x endpoint matrix, CSRF on login and writes, the login limit and upload cleaning.
Rejected: JWT in localStorage (the task forbids it); reusing Django admin's LogEntry (no old value); signals for the audit log (they do not know who made the change or the request's transaction boundaries as clearly); adding new permissions to roles.py (the developer froze it).
Revisit when: more than one backend instance runs (move the login-limit counters and sessions to Redis), or the staff grows enough that roles need editing in the UI.

## 2026-12-18 — Roles move out of Django /admin/ step by step (answers to OPEN_QUESTIONS #44, #45)
Why: the developer decided: accounts/roles.py stays as it is; the superadmin, content manager and analyst move to the new admin/ panel, the tenant to the Telegram Mini App (next stage); Django /admin/ stays only for the superadmin, with 2FA; each role loses /admin/ only when its new place is ready. So Stage 12 changes nothing in /admin/; closing it for the content manager and analyst and switching the superadmin's /admin/ to django-otp's OTP admin site are Stage 13 tasks (the 2FA setup page must exist first, or the superadmin is locked out); the tenant cabinet closes with the Mini App.
Rejected: closing /admin/ now (the pages are not built yet: staff would have no tool); keeping /admin/ for every role (two panels, two attack surfaces).
Revisit when: the developer changes the order, or the Mini App tenant cabinet is ready.


## 2026-12-18 — Admin design system: the site's tokens copied as one source, a denser layer on top, dark by system setting
Why: the developer asked for the same brand as the site but denser and easy on the eyes all day. The admin imports an exact copy of frontend/app/tokens.css (a test fails if they differ, as with the 3D data), and admin.css adds only density (36 px controls with a mouse, 44 px on touch screens, 15 px text) and colours mixed from brand tokens with color-mix(), so no second palette can drift. Dark mode follows the operating system unless the person picks light or dark (all-day use, evening shifts); the brand's dark values already existed and passed contrast; the admin's 15 text pairs are checked in both themes by a test. Components are our own small React components on native elements (<dialog>, <table>, <select>), no UI kit.
Rejected: a UI library (shadcn/ui, MUI: a second visual language and many packages for ~10 components); importing the CSS straight from ../frontend (the admin Docker build only sees admin/); a separate admin palette (two brands to keep in sync).
Revisit when: the admin needs complex widgets (date range picker, combobox with search) — then a headless library such as Radix may pay off.


## 2026-12-18 — APPROVED: the staff admin panel is a separate Next.js app in admin/ (supersedes the PROPOSED entry below)
Why: the developer answered "davom et" to the question "admin/ alohida ilova bo'lishini tasdiqlaysizmi va 1-bosqichni boshlaymi?" (2026-12-18). Reasons as in the proposal: separate bundle, headers and deploy; same-origin proxy to Django so the session and CSRF cookies stay httpOnly and first-party.
Rejected: route group inside frontend/; only the Django admin (see the proposal).
Revisit when: the two apps duplicate many components.


## 2026-12-18 — PROPOSED (waiting for the developer's approval): the staff admin panel is a separate Next.js app in admin/
Why: the developer asked for a separate admin frontend and to compare it with a route group inside frontend/. A separate app keeps admin code, its login and its dependencies (charts, forms, file upload) out of the public site's bundle and pages; gets its own security headers (no indexing, strict CSP, no Telegram Mini App script) and can live on its own subdomain; deploys and rolls back on its own, so a public-site deploy cannot break moderation and the reverse. The browser talks only to the admin app's own origin: Next.js rewrites `/api/admin/*` to Django, so Django's httpOnly session cookie and CSRF cookie are first-party and no CORS or token in localStorage is needed. Brand tokens are taken from frontend/app/tokens.css as one source (a copy checked by a test, as with the 3D data), with denser admin sizes on top.
Rejected: a route group `frontend/app/(admin)/` (one deploy and shared components, but the public ISR site and a session-based admin share one server, one middleware and one bundle config: a mistake in one exposes the other; Mini App and analytics scripts would load in the admin); keeping only the Django admin (works today, but the requested dashboard, side-by-side moderation, map zone editor and charts are hard to build in it).
Revisit when: the developer chooses the route group, or the two apps start duplicating many components (then a shared package).


## 2026-12-18 — Analytics: own anonymous events table and an admin report page, not a third-party tracker
Why: TZ 3 and 8 need searches (with the share of successful ones), card views, contact clicks and promotion views per day/week/month, and the developer chose to build it now. A third-party tracker cannot know whether a search found a store or link a click to our store, and would send visitors' data to another company. One `Event` row per action, with no IP, cookie or id, answers the TZ KPIs with a few SQL aggregations. The browser posts to the Next.js `/api/events` route (60 a minute per visitor), which forwards to Django (validation, a 600/min ceiling because every request comes from one server address). The bot records its own searches and card views (channel `bot`).
Rejected: Google Analytics / Plausible (no search success or store-level funnel without custom setup; cookies or a paid plan); counting in the server logs (no search results count, no clicks on tel: links).
Revisit when: the events table passes a few million rows (add a daily summary table), or the stakeholder wants the weekly and monthly reports sent automatically (OPEN_QUESTIONS #41).

## 2026-12-18 — Roles as Django groups rebuilt from code; tenant cabinet inside the Django admin
Why: the developer's table (Superadmin; Kontent-menejer: stores, promotions, approvals, no roles; Analitik: only reports; Ijarachi: only their store; visitor: no role) maps onto Django's own permissions: Superadmin is `is_superuser`, the other three are groups whose permissions `accounts/roles.py` sets after every migrate, so a role is reviewed in code and tests, not by clicking. The developer chose the cabinet inside the admin: one login page that already has rate limiting, no new auth API. Proxy models (`MyStore`, `MyProduct`, `MyPromotion`, `MyRequest`) give the tenant their own pages filtered to their store; saving creates a `Submission` (TZ 5: unapproved data is not public), the same table the bot uses, so the history and the approval screen are shared. Only a price applies at once, as in the bot (PRD U9). Contacts (phone, Telegram, hours) became a new submission kind because TZ 5 lists them.
Rejected: a separate cabinet page on the website (own login, sessions or tokens, CSRF: a new security layer to build and review); Telegram Login on the site (needs an HTTPS domain set in BotFather, not testable locally); editing the real Store/Product admin with per-row checks (one missed check leaks another store's data; proxies keep the tenant's admin small and separate).
Revisit when: tenants ask for a branded cabinet or mobile-first screens, or 2FA is added (OPEN_QUESTIONS #40).


## 2026-12-17 — Bot keeps one HTTPS connection to Telegram open; the Mini App sits on the chat menu button ("📱 Mini App")
Why: the developer's test showed "answerCallbackQuery: query is too old" and "getUpdates: handshake timed out". Measured from the container: a new HTTPS connection to api.telegram.org took 2–25 s, a reused one 0.13–0.9 s; with one new connection per call the bot answered presses after Telegram's deadline. Now `BotClient` reuses one keep-alive connection (one retry only when the idle connection was closed before sending), the webhook uses one client per process, and a refused answerCallbackQuery no longer drops the press. The developer's screenshot A2 shows a "Mini App" button left of the message field: `setChatMenuButton` with `{type: web_app, text: "📱 Mini App"}` opening the site's home page (map, stores, promotions one tap away); it needs an https:// site, so local testing uses a Cloudflare quick tunnel (compose profile `tunnel`, `run_bot_polling --site-url`). This changes the earlier menu button text and target (map).
Rejected: dropping old updates on start (messages sent while the bot was off would be lost); a longer timeout (presses would still expire); ngrok (needs an account and token).
Revisit when: the bot runs on the server with a webhook (connection reuse per worker is still needed), or the developer wants the button to open the map directly.


## 2026-12-17 — The Mini App is the website itself, opened inside Telegram; Telegram's data is verified on the server
Why: TZ 4 says the map opens "in a Telegram Mini App or the site's mobile page", TZ 6 asks to verify Telegram authorization on the server; the developer chose the customer part only (tenant work stays in the bot). So no second app: the bot's map buttons and the chat menu button open the site's pages as a Mini App; `TelegramMiniApp` loads Telegram's SDK only when Telegram's launch data is in the URL (normal visitors load nothing extra), calls ready/expand, shows Telegram's Back button, paints Telegram's header in the site colours and keeps t.me links inside Telegram. The launch data goes through the site's own `/api/miniapp` route to Django, which checks the HMAC signature with the bot token and the 24-hour freshness (ASSUMPTION), and answers only the language the person chose in the bot; nothing new is stored. Verified end to end with data signed by the real token: forged data 403, genuine data switched /uz/map to /ru/map with the store pin kept.
Rejected: a separate Mini App build (two UIs to keep equal); trusting `initDataUnsafe` in the browser (anyone can fake it); a tenant cabinet in the Mini App (developer: not now).
Revisit when: the stakeholder wants the tenant cabinet or analytics inside the Mini App, or Telegram changes the validation rules.


## 2026-12-17 — Telegram bot as a Django app with a small own Bot API client (no bot library)
Why: the developer asked for the bot to meet all the stakeholder's requirements (TZ sections 3, 4, 5, 7: menu of 7 items, store/category search in Latin and Cyrillic Uzbek and Russian, store card with "Xaritada ko'rish", promotions, address/hours, contact, language, the same database as the site, official Bot API with webhook, a tenant mode whose changes are published only after admin approval). The bot needs ~8 Bot API methods, all plain HTTPS calls; the logic lives on the Django models, so handlers are plain functions tested without a token. Webhook requests are checked with Telegram's secret_token header; `run_bot_polling` serves local development where there is no public HTTPS address. The search is a Python port of `frontend/lib/search.ts` with the same test cases. RESEARCH.md section 9.
Rejected: aiogram 3 and python-telegram-bot (async-first, need a bridge to sync Django and the ORM); pyTelegramBotAPI (an extra dependency with its own state handling next to the database state).
Revisit when: the bot grows (payments, groups, many-step dialogs) or the Mini App needs more than opening the site.


## 2026-12-17 — After the site MVP, the next work is the Telegram bot, the Mini App and the tenant cabinet
Why: the developer said the site is ready for the MVP and there is time before the hand-in date. The stakeholder's TZ asks for all three: the Telegram bot is in the MVP table (section 3, "one database with the site"), the bot and Mini App in section 4, the tenant cabinet in sections 2 and 5, and voice message 2 says each shop could post its products and prices through a bot. Our PRD had them as "Later" (F17, F18) only to fit the time (OPEN_QUESTIONS #8).
Rejected: deploying and polishing the site only (the TZ MVP is not complete without the bot).
Revisit when: the stage plan is confirmed by the developer; the order and scope of the three parts are not decided yet.


## 2026-12-17 — The store list opens with the 4 blocks; a block shows its own stores
Why: the developer asked that "Do'konlar" first shows the 4 block names and, on a tap, the stores of that block. The block is kept in the URL (`/uz/stores?building=B`), so the choice can be shared and the back button works; each block card shows its store count (15). The block select in the filter form was removed, because the cards do the same job.
Rejected: a separate page per block (`/stores/b/<code>`: more routes for the same list); hiding the search until a block is chosen (searching by name or product across the whole mall would get harder, PRD M1). ASSUMPTION: a search or a category/floor filter without a block still lists stores from all 4 blocks; the developer did not say otherwise.
Revisit when: the developer wants the search limited to the chosen block, or the real mall has a different number of blocks.


## 2026-12-17 — The whole site shows the 3D mall: 4 blocks x 3 floors, 60 shops, a Building model in the backend
Why: the developer asked that a store shows its block and that the map can switch blocks, then chose "Sayt = 3D (60 do'kon)" over keeping the 21 old stores. One source: `frontend/lib/demo3d/data.ts`; `scripts/export-demo-mall.mts` writes `demo_mall.json` for `seed_demo` and the 12 SVG plans from the same shop rectangles, and tests fail if the export is stale, so a shop is always in the same block, floor and zone on /3d, the store list and the map (PRD M2). Backend: new `Building` (code, translated name, order), `Floor.building` with floor numbers unique per block, zone codes `B-2-03`. The seed deletes the old demo stores, including names the developer had edited in the admin (agreed in the question). Supersedes the "3 floors, ~24 stores" demo decision (PRD F7) and lifts the Stage 2 "do not touch backend models" constraint for this change.
Rejected: keeping 21 stores and assigning blocks (the assignment would be invented); a Python copy of the 3D generator (two implementations drift); a /api/buildings endpoint (the floors already carry their block).
Revisit when: the stakeholder sends the real blocks and shops (OPEN_QUESTIONS #30): then the JSON comes from the admin data instead of data.ts.


## 2026-12-17 — 3D demo: the page uses the site colours; only the scene overlays stay dark
Why: the developer saw the whole page turn dark navy on /3d and asked that the site colour does not change. The `.d3` block now maps its `--d3-*` variables to the site tokens; `.d3-stage` re-defines them dark for the labels, compass and floor picker drawn over the 3D sky, where light chips would not read. Status colours in lists use `--color-success/warning/danger`. Supersedes the "own dark palette" part of the 2026-12-16 3D demo decision.
Rejected: keeping the dark page (the developer's complaint); light overlays on the scene (text over a bright sky fails contrast).
Revisit when: the 3D demo gets its own full-screen app shell (Telegram Mini App), where a dark theme could return as a whole.

## 2026-12-17 — 3D demo: blocks have invented names and open as a list of sections by floor
Why: the developer asked for names instead of A–D ("binolar nomini demo uchun o'ylab topishing mumkin") and, when a block is pressed, its floors with their sections ("bo'limlar"). Names: Navroʻz, Chinor, Zarafshon, Gulshan (ru: Навруз, Чинор, Зарафшан, Гулшан); generic words, no real brand. Ids stay A–D so URLs and tests do not change. Inside a block the shops are called "boʻlim / отдел".
Rejected: naming each block after its largest shop (the sign board already shows that, two names per block would confuse).
Revisit when: the mall sends real block or wing names.

## 2026-12-17 — Floor map: lift, escalator and entrance are buttons; full screen is its own button
Why: the developer pressed them and "nothing worked": they were drawings, and ⤢ only reset the zoom. Now: lift opens a floor chooser, escalator goes one floor up (down from the top), entrance explains where it is, ⤢ opens full screen (Fullscreen API plus a fixed layer for iPhone), ⟲ resets the zoom. The chosen shop is also written right above the plan, and a choice in the list below scrolls the map back into view.
Rejected: removing the icons (they are useful landmarks); a route from the entrance to the shop (needs a walkway graph, out of MVP scope).
Revisit when: wayfinding (routes) is requested.


## 2026-12-16 — 3D navigation like apartment catalogues: real building on the building level, an opened floor shown alone, a floor picker inside the scene
Source: developer, 2026-12-16 ("bino qavati ustiga bosganda o'sha qavatning o'zi chiqsin va o'sha joyning o'zida qavatlarni almashtirish imkoni bo'lsin"; "crmdev.uz saytidagi 3D ni tahlil qil, shunga o'xshash bo'lsin").
Why: on crmdev.uz (looked at in the browser, nothing copied) a tap on a building zooms to it and keeps its real façade, a vertical floor picker appears on the left of the scene, and a chosen floor is shown alone (a floor "cut"); the picker stays to switch floors in place. Our old flow turned the opened building into a glass box with faded lower floors, which the developer read as "a rectangle appears". Now: building level = stone walls + façade (windows, signs) and an accent outline; a tap on the walls opens the floor at that height (`floorAtHeight`, tested); floor level = only that floor, no walls, no other floors or buildings; the picker (3, 2, 1, whole building; `aria-pressed`, 40 px buttons) works on building, floor and shop levels. This supersedes the "cutaway" part of the 3D entries below (glass shell, faded lower floors, façade removed on the building level).
Rejected: keeping the glass cutaway (the developer found it confusing); a picker only in the list under the scene (the developer wants to switch floors without leaving the 3D view); fading other floors instead of hiding them (they still covered shops when orbiting).
Revisit when: a real mall model with real façades arrives, or user tests show people do not notice the picker on phones.

## 2026-12-16 — An opened floor in 3D reads like a floor map: every shop shows name + category, names can be tapped
Source: developer, 2026-12-16 ("bino etaji ustiga bosganda harita, do'kon nomi va kategoriyasi chiqsin").
Why: after a floor is opened the visitor is looking for a shop, so every shop on that floor carries a label with its name, category and status icon, also while one shop is selected (bold). The camera looks almost straight down (70°) so the floor reads like a plan. Labels are tappable (building → floor → shop), because people tap the words they read; they stay out of the tab order since the same choices are buttons in the lists under the scene.
Rejected: labels only on the selected shop (the floor looked like empty boxes); a separate 2D plan inside the 3D page (the /map page already does that); 3D text (a font download, blurry on phones).
Revisit when: floors get more than ~8 shops (labels start to overlap on a 360 px phone; then show categories only when zoomed in).

## 2026-12-16 — Richer 3D scene made entirely in code, with automatic quality tiers and a day/night toggle
Source: developer, 2026-12-16 ("crmdev.uz darajasini ilhom sifatida ol, lekin kodi, modeli, teksturasidan foydalanma"); scope picked by the developer: lighting and shadows, materials and detail, day/night with status colours, cutaway interiors, automatic quality.
Why: crmdev.uz was looked at only for the level of detail (labels over buildings, trees, roads, a living plaza). Nothing was downloaded: every shape is a primitive, every texture (asphalt, paving, grass, stone, tiles) is generated by a seeded function (lib/demo3d/texture-data.ts), the sky is a 10-line shader. No model or image files, so no licence question and no extra download. Quality tiers (high / medium / low, lib/demo3d/quality.ts) start from deviceMemory, cores and pointer type; PerformanceMonitor steps down one tier at a time (shadows → people and cars → list), so weak phones keep the old behaviour. Furniture layout per category is pure data with tests (inside the shop, doorway free).
Rejected: glTF models or photo textures from a marketplace (licence checks, 1–5 MB per model, slower on 3G); drei Environment/Sky presets (HDR files fetched from a CDN at runtime); baked lightmaps (need Blender and a build step); real point lights per street lamp (one light per lamp is too slow on phones; an additive light patch on the ground looks close enough).
Revisit when: a real mall model exists (then load the client's glTF and keep the tiers), or measurements on real phones show the "medium" tier under 30 fps.

## 2026-12-16 — Shop status shown in 3D as a coloured strip at the door plus icon + text in the label and a legend
Why: WCAG 1.4.1 (colour is never the only signal) and the "no other shop highlighted by mistake" rule: the selected shop keeps the accent colour; status uses a different place (the door strip) and the same icons as the list (✓, clock, ⊘), so colour-blind visitors read it from the label and the legend.
Rejected: colouring whole shop boxes by status (clashes with the selection highlight and fails 1.4.1); 3D text (a font download, blurry on phones).
Revisit when: the client names the statuses (OPEN_QUESTIONS #28–30) or asks for more states.

## 2026-12-16 — 3D quality steps down only on measured slowness; no PerformanceMonitor fallback; one retry after a real context loss
Why: drei's PerformanceMonitor counts every judgement (good fps too) towards `flipflops`, so with `flipflops={3}` a fast device at 60 fps reached `onFallback` after ~12 s and the page switched to the list saying "3D is slow" (seen in the desktop app's browser; present since the first 3D version). Now only `onDecline` acts: high → medium → low → list. R3F also forces a context loss when the canvas unmounts; that event is ignored now (it used to replace the "slow" notice with "3D failed"). A real context loss (common on phones when the GPU is busy) gets one retry at the lowest tier on a new canvas; a second loss shows the list.
Rejected: keeping `onFallback` with a larger `flipflops` (it still fires on fast devices, only later); retrying forever after context loss (a broken GPU would flicker).
Revisit when: measurements on real phones or in Telegram show the tiers switching too often or too late.

## 2026-12-16 — Phone menu: one scrollable row, not a hamburger or a bottom bar
Why: the five links wrapped to two rows and the header took ~150 px at 360 px; one row with a fade on the right keeps every link one tap away and costs ~60 px, with no JavaScript.
Rejected: hamburger menu (hides the main sections behind an extra tap, needs JS and focus handling); bottom tab bar (better for an app, but overlaps the Telegram Mini App's own bar and the 3D toolbar).
Revisit when: the menu grows past ~6 links, or analytics show the last links are rarely reached on phones.

## 2026-12-16 — Home: visit strip under the hero, category counts, Uzbek apostrophes in data
Why: the design critique found hours and phone ~1800 px down on a phone (TZ: main info in 2–3 taps); a strip under the hero shows hours, a call button and a jump to the address. Categories show store counts and hide empty ones. Seed data used ASCII ' (sovg'a) while the UI used ʻ; both now use ʻ/ʼ, guarded by tests.
Rejected: moving the whole visit section up (pushes categories and promotions down); a live "open now" badge (needs structured hours from the admin, which MallInfo does not have yet).
Revisit when: MallInfo gets structured opening hours, then add "Hozir ochiq / yopiq".


## 2026-12-16 — Design system as layered CSS tokens in frontend/app/tokens.css; dark mode opt-in only
Source: developer, 2026-12-16 (design system request: colours, fonts, scales, components, as CSS tokens + guide).
Why: one file of tokens (primitive → semantic → component) lets the client's colour feedback change one line. Old names (--bg, --accent, ...) are kept as aliases, so the live UI did not change (checked in the browser: same computed colours, 375 px no scroll). Every text pair meets WCAG AA (light ≥ 4.85, dark ≥ 6.9); control borders ≥ 3:1. Dark mode is ready but switched on only by `data-theme="dark"`, because globals.css still hard-codes #fff in inputs and buttons. System fonts stay: no download, Uzbek Latin and Cyrillic everywhere.
Rejected: a CSS framework (Tailwind) or a component library (a rewrite of working pages); turning dark mode on for prefers-color-scheme now (white inputs on a dark page); web fonts now (extra download before Lighthouse is measured).
Revisit when: globals.css uses only tokens (then enable dark mode by system setting), or the client gives brand colours or fonts.

## 2026-12-16 — Local backend host port is 8011 (supersedes the 8010 default of 2026-12-15)
Source: developer, 2026-12-16 ("beckent uchun 8011 portini o'zim to'irladim qolganlarini ham shunga moslar").
Why: the developer changed docker-compose to 8011 on their machine; README and comments now say the same. Only the host side changes; containers still talk to backend:8000.
Rejected: going back to 8010 (the developer's choice is 8011).
Revisit when: 8011 is taken on another machine (override with BACKEND_PORT).

## 2026-12-16 — On-demand revalidation: Django calls POST /api/revalidate once per transaction, failures only logged
Why: with ISR alone an admin change shows up within 60 s; with the call it shows on the next visit (local prod build: 1 s). One `revalidatePath("/[lang]", "layout")` covers every page, so the backend does not need to know which pages show a store. The call runs after the transaction commits (no rebuild from data that is then rolled back) and at most once per transaction (seed_demo and admin inlines touch many rows). A down frontend must never block saving in the admin, so errors are logged, not raised. The secret is compared with a constant-time check; the route is limited to 30 calls/min per IP.
Rejected: revalidating only the changed store's paths (needs a list of every page that shows a store: home, list, map, promotions; easy to miss one); a webhook queue such as Celery (a new service for one HTTP call).
Revisit when: the site has many pages and a full rebuild becomes slow, or saves become frequent (then debounce).

## 2026-12-16 — Admin login limited to 10 POSTs per IP per 15 min with our own middleware and Django's cache
Why: Django admin has no limit, so a password can be guessed without end (AGENTS.md: rate limiting on login). A 25-line middleware covers it; counting every POST (not only failures) keeps it simple and still stops guessing. The client IP follows DRF's NUM_PROXIES rule, so a faked X-Forwarded-For cannot reset the count (a test checks this). LocMemCache keeps counts per process, which is enough for one small Railway instance.
Rejected: django-axes (a new dependency with its own tables and lockout admin, more than a demo needs); counting only failed logins (needs hooking into auth signals; the gain is small here).
Revisit when: the backend runs on several instances or workers (move the cache to Redis), or real staff accounts appear (add 2FA, already planned).

## 2026-12-16 — 3D exterior follows the developer's reference image: the 4 "buildings" are 4 blocks of one long building
Source: developer, 2026-12-16 ("3 d uchun rasmda foydalan dokon nomlarini bizning demoga mosla" + a render of a 3-storey building with 4 shop fronts).
Why: the image shows one long 3-storey building with 4 shop fronts, a wooden entrance tower in the middle, parking at both ends. Mapping each shop front to one of the brief's "4 bino × 3 qavat" keeps the data model and all tests; only the block centres changed (a row, A–B | entrance | C–D). The brand names in the image (Samsung, Techno, Eldorado, Uzum) are real companies, so each sign shows one of our invented shop names (`signShop`: the largest front-row ground-floor shop); a test forbids those brands.
Rejected: four separate buildings each styled like the image (the image is clearly one building); renaming our shops to the brands (impersonation of real companies in a demo).
Revisit when: the developer says the 4 buildings must stand apart (OPEN_QUESTIONS #31), or real tenant names and logos come with permission.

## 2026-12-16 — Façade built from instanced boxes and canvas-texture signs, shown only on the complex level
Why: the exterior has ~300 repeated parts (glass, frames, mullions, slats, trees, cars); drei <Instances> draws each kind in one call (~15 draw calls in total), so phones keep their frame rate. Sign text is drawn on a 2D canvas with the page's own font (no web-font download, works in Telegram's web view). The façade is removed on the building level and deeper (`decorVisible`), because a cutaway must show the floors, not the walls. The three.js chunk grew from 254 to 257 KB gzip; other pages unchanged.
Rejected: a downloaded glTF model of the building (needs a 3D modelling tool and a larger download); one mesh per part (hundreds of draw calls).
Revisit when: a real architect's model arrives: load it as glTF (Draco-compressed) instead of the generated boxes.

## 2026-12-16 — Camera fits the selected object's box, not a sphere; portrait phones see the row from the side
Why: a sphere around a 102 m long row is mostly empty space, so on a 360 px screen the building was a thin strip. `fitBoxDistance` computes the exact distance at which all 8 corners of the focus box are in the picture (a test checks this for every selection at 4 screen shapes). On a portrait screen the complex view looks from far left (azimuth −62°), so the row runs into the depth of the picture and fills it.
Rejected: a fixed camera position per level (breaks on other screen shapes); letting OrbitControls zoom to fit (no such feature; would need trial and error).
Revisit when: the scene gets objects that are not boxes (then fit their bounding boxes the same way).

## 2026-12-16 — 3D shop picker built as a separate synthetic demo page (/uz/3d), on the developer's request
Why: the developer asked for it with a full brief (4 buildings x 3 floors, F4 detail, cutaway, fallback). It is not in the stakeholder's TZ, so it uses invented data in `frontend/lib/demo3d/` and does not touch the backend models (Stage 2 constraint). Its own dark palette (#1A212F / #BC7D6B / #F7F2F0) comes from the brief; it is scoped to the `.d3` block so design A elsewhere is unchanged.
Rejected: driving it from the real catalog API (the real mall has one building and 3 floors; the backend would need building and 3D geometry fields); replacing the 2D map (2D stays the main, fast way).
Revisit when: the stakeholder sees the concept and wants it for the real mall: then add buildings and shop geometry to the backend and feed the same `Shop` shape from the API.

## 2026-12-16 — three.js 0.187 + @react-three/fiber 9.8 + @react-three/drei 10.7, loaded only by next/dynamic(ssr:false)
Why: the brief fixes the stack. Versions pinned exactly (checked with `npm view` on 2026-12-16; R3F 9 peer range is react >=19 <19.4, we use 19.3). A prod build shows three.js in one lazy chunk of 254 KB gzip that is not in the initial scripts of any page, including /uz/3d itself (it loads after the page decides on 3D).
Rejected: plain three.js without React (more manual cleanup code); Babylon.js (heavier, not the requested stack); a pre-rendered video or image sequence (no free choice of building and shop).
Revisit when: the 3D page fails the Lighthouse mobile target; then render on demand (`frameloop="demand"`) or ship a lighter static fallback first.

## 2026-12-16 — 3D labels are plain HTML moved by our own projection, not drei <Html>
Why: with React 19.3 in dev, drei <Html> logged "Attempted to synchronously unmount a root while React was already rendering" on every level change, and one building label ("A bino") never appeared. Our `LabelProjector` projects each label point with the camera every frame and writes the CSS transform directly: no extra React roots, no re-render per frame, no console errors.
Rejected: drei <Text> (downloads a font from a CDN at runtime: breaks offline and in strict web views); no labels (names are needed to pick a shop).
Revisit when: drei fixes <Html> for React 19, or labels need to hide behind walls (occlusion).

## 2026-12-16 — 3D rules (visibility, highlight, camera goal) are pure functions in lib/demo3d/scene.ts
Why: "the wrong shop must not be highlighted" and "other buildings must not block the view" can then be tested in Vitest without a GPU: the highlight compares the full shop id (A-2-03), never the name or the local number, and a line-of-sight test checks 9 camera positions per selection (including low user-orbit angles) against every other building.
Rejected: testing the canvas with @react-three/test-renderer or screenshots (slower, flaky, needs more dependencies).
Revisit when: the scene gets behaviour that only exists in three.js (custom shaders, animations); then add a browser test.

## 2026-12-16 — Shop status is computed in Asia/Tashkent time on the client after mount
Why: a visitor's phone may be set to another time zone; Tashkent has no daylight saving (UTC+5). Computing after mount avoids a server/browser hydration mismatch; until then the badge says "Holat hisoblanmoqda…". Closing times after midnight (08:00–01:00) are supported and tested. "Vaqtincha yopiq" (an admin flag) wins over the hours.
Rejected: computing on the server at build time (static page: the status would be frozen until the next rebuild).
Revisit when: shops get per-day schedules or holidays (then store a weekly schedule).

## 2026-12-16 — Telegram Mini App support without loading Telegram's script for everyone
Why: `telegram-web-app.js` is added only when the URL hash has `tgWebApp*` launch parameters; then `ready()` + `expand()` are called and t.me links go through `openTelegramLink`. Ordinary visitors download nothing extra. Phone numbers are also printed as text in case a web view blocks `tel:` links.
Rejected: always loading the script (an extra third-party request on every visit).
Revisit when: the bot and Mini App (PRD F18) are built; test `tel:` on real Android and iOS Telegram (OPEN_QUESTIONS #29).

## 2026-12-15 — Stages 3 and 4 built locally right after Stage 2, before any deploy
Why: the developer asked to cover every stakeholder requirement now ("mijoz talabini to'liq o'rganib chiqib yetishmayotgan qismlarni qo'sh"); the map is the stakeholder's main request. Comparing PRD Must items with the app showed missing: map (F3), catalog-to-map link (F2), store location (F4), home (F1), promotions page (F5), about page.
Rejected: deploying 0.2.0 first (accounts not ready); building Later items (bot, tenant cabinet, analytics) now (PRD keeps them for later).
Revisit when: accounts are ready: deploy, then release 0.2.0, 0.3.0, 0.4.0 tags in order or one 0.4.0 release (developer decides).

## 2026-12-15 — Floor plans are SVG files inlined into the page; our own pan/zoom instead of svg-pan-zoom
Why: TZ asks for SVG polygons with a store id per zone. Each plan is a file in `frontend/public/maps/`, zone `id` = `Zone.code` from the admin, so a real plan from the mall replaces the file without code changes. The plan is read on the server and inlined, so zones can be styled, focused with the keyboard and clicked. Pan, pinch and zoom buttons are ~60 lines of tested pure functions (`lib/mapView.ts`) that change the SVG viewBox; svg-pan-zoom needs Hammer.js for pinch and is not maintained for React.
Rejected: a canvas or map library (Leaflet: made for geographic maps, heavier); one PNG per floor with clickable areas (does not scale, no keyboard access).
Revisit when: plans get hundreds of zones or need routing ("you are here" in TZ stage 2); then consider a dedicated indoor-map tool.

## 2026-12-15 — Floor plan files are only read by safe file name and must contain no scripts
Why: the plan is inserted as HTML (`dangerouslySetInnerHTML`). The file name comes from the admin (`Floor.svg_file`), so only `name.svg` without folders is accepted, and a test fails if a plan contains `<script` or `on...=` attributes.
Rejected: letting admins upload SVG files (SVG can carry JavaScript; would need sanitizing).
Revisit when: admins must upload plans themselves; then sanitize on upload (e.g. DOMPurify on the server).

## 2026-12-15 — Stage 2 is split: local part now, deploy and on-demand revalidation later
Why: the developer said "deploy hali yo'q" and defined done as working in docker compose. Revalidation needs a Vercel URL and a new Django signal, which cannot be tested without the deploy. Until then pages refresh their data at most every 60 seconds (ISR).
Rejected: finishing all of STAGES.md Stage 2 now (blocked on accounts and deploy).
Revisit when: the developer opens Vercel/Railway/Neon accounts; then add `/api/revalidate`, deploy, and release 0.2.0.

## 2026-12-15 — No i18n library: Next.js `app/[lang]` routes, JSON dictionaries and `proxy.ts`
Why: two languages and about 40 interface strings; the approach is the one in the Next 16 docs (node_modules/next/dist/docs/app/guides/internationalization.md) and adds no dependency. `/` redirects by the browser's first language (ru → /ru, otherwise /uz). TypeScript checks that ru.json has the same keys as uz.json.
Rejected: next-intl (plural rules and formatting helpers we do not need yet, one more dependency to keep up to date with Next 16).
Revisit when: we need plural forms, many more strings, or a third language.

## 2026-12-15 — Store search and filters run in the browser over the full list; filters live in the URL
Why: 21 stores (a real mall maybe 100–300) are a few KB of JSON, so filtering in the browser is instant while typing and needs no backend change. Query, category and floor are kept in `?q=&category=&floor=`, so a filtered list can be shared and the Back button works.
Rejected: a backend search endpoint (a request per keystroke, more code, no benefit at this size).
Revisit when: the store list grows past ~1000 or needs full-text ranking.

## 2026-12-15 — API docs with drf-spectacular (OpenAPI 3, Swagger UI at /api/docs/), closed to the public in production
Why: the developer asked for Swagger and chose drf-spectacular; version 0.30.0 lists Django 5.2 support and generates OpenAPI 3. Swagger UI files come from drf-spectacular-sidecar and are served by our own server (no external CDN). The schema lists every endpoint, so in production only staff logged in at /admin/ can open it; `API_DOCS_PUBLIC=true` opens it on purpose.
Rejected: drf-yasg (OpenAPI 2 only, its last listed Django version is 5.2, no 6.0); public Swagger in production (shows the whole API surface to anyone for no benefit to visitors).
Revisit when: the API gets outside consumers (e.g. the Telegram Mini App); then publish the docs.

## 2026-12-15 — Plain static files storage when DEBUG, WhiteNoise manifest storage in production
Why: the manifest storage needs `collectstatic` to have run; in local development and tests it has not, so Swagger UI failed with "Missing staticfiles manifest entry". The production image runs collectstatic during the build, so production keeps hashed names and long caching.
Rejected: running collectstatic in the dev container on every start (slow, and still breaks tests).
Revisit when: never, unless static files move to a CDN.

## 2026-12-15 — Public API returns both languages in one response ({"uz": ..., "ru": ...})
Why: Next.js builds /uz and /ru pages on the server from the same data; one response per resource keeps caching simple and the API has no language state. Demo data is small (21 stores), so the extra bytes do not matter.
Rejected: language chosen by `?lang=` or `Accept-Language` (two cache entries per URL, easy to mix up languages).
Revisit when: a resource grows large enough that sending both languages slows pages down.

## 2026-12-15 — Store.telegram stores only a username, never a URL; Store.name is not translated
Why: accepting any URL would let anyone with admin access put an arbitrary link on the public site; the frontend builds https://t.me/<username>. Brand names are written the same way in Uzbek and Russian.
Rejected: free-text Telegram link field; translated store names.
Revisit when: stores need other contact links (Instagram, website); add validated fields for them.

## 2026-12-15 — Docker: multi-stage Dockerfiles (dev/prod) for backend and frontend; docker compose only for local development
Why: the developer requires Docker before deploy. The same backend Dockerfile runs locally and on Railway, so "works on my machine" gaps are smaller. Node.js is not installed on the developer's computer, so the frontend runs in a container. Verified locally on 2026-12-15: compose (Postgres 17 + Django dev server) answers /health with 200; the prod stage runs gunicorn on $PORT and serves admin static files via WhiteNoise.
Rejected: letting Railway auto-detect and build without a Dockerfile (less control, local and production differ); running Neon from local development (depends on internet and free-tier compute hours).
Revisit when: Railway's Dockerfile build from a subfolder does not work as expected (to verify at the first deploy), or the frontend moves off Vercel (then the frontend prod stage is used).

## 2026-12-15 — Backend runtime: Python 3.13 and Django 5.2 LTS with pinned versions
Why: Django 5.2 is the long-term support release (security fixes for years) and supports Python 3.10–3.14; Django 6.0 needs Python 3.12+ and is newer, so third-party packages (modeltranslation, DRF) are less likely to have tested it. Python 3.13 instead of the local 3.14 because it has been stable longer. Installed and tested: Django 5.2.20, DRF 3.18.3, psycopg 3.3.10, gunicorn 23.0.0, whitenoise 6.12.0, dj-database-url 3.1.2.
Rejected: Django 6.0 (newer features we do not need for the MVP).
Revisit when: a needed package requires Django 6, or Django 5.2 support ends.

## 2026-12-15 — Map marker: red pin instead of the red dot
Why: the developer asked for a pin. The client's voice message said a red mark ("nuqta bo'lib"), and a red pin keeps that intent (a red mark showing the store's place and floor) while being easier to recognize on a small phone map. Same color token `--marker`; the pin tip sits inside the zone.
Rejected: plain red dot (the client's literal words).
Revisit when: the client sees the demo and prefers a dot.

## 2026-12-15 — Design direction A (warm premium) with a slightly richer palette
Why: the developer chose A; the client asked for a minimal, premium, calm look. The first bronze (#9A7B4F) had contrast 3.6 on its background, below the 4.5 needed for text, so we deepened the cream and bronze (bronze #7E5F2F, 4.85 on the page background). The red map marker stays, because the client described a red dot.
Rejected: B (monochrome, stricter but colder), C (soft teal, friendlier but less "premium").
Revisit when: the client sees the demo and prefers another look; colors live in CSS variables, so a change is cheap.

## 2026-12-15 — Rendering: server-side render with ISR; the browser never calls the backend directly
Why: the store list changes rarely (developer, 2026-12-15), so cached pages are fast and good for SEO and Lighthouse. Next.js fetches from the API on the server, so browsers need no CORS access to Django.
Rejected: client-side fetching on every visit (slower first paint, needs CORS, exposes API traffic).
Revisit when: data must update instantly for visitors; then lower the revalidate time or use on-demand revalidation only (already planned via the Django post_save signal).

## 2026-12-15 — Admin auth: Django login + password for the MVP; 2FA after the client approves
Why: the developer decided; fastest path for the 1–2 week MVP. Login attempts will be rate-limited (AGENTS.md rule).
Rejected: 2FA in the MVP (more work and a paid-server decision pending).
Revisit when: the client approves the MVP and moves to a paid server (developer, 2026-12-15); add 2FA (django-otp, to verify) then.

## 2026-12-15 — Demo data: 3 floors (~24 invented stores), floor switching is part of the demo
Why: the developer wants to show moving between floors; this replaces the earlier 2-floor assumption. The TZ suggests a 1-floor pilot, but the demo must prove the multi-floor map.
Rejected: 1-floor prototype (cannot show floor switching); 2 floors (smaller than the developer's goal).
Revisit when: the real floor plans arrive (OPEN_QUESTIONS #1).

## 2026-12-15 — Monorepo (backend/ and frontend/), five stages from 0.1.0 to 1.0.0
Why: one repository keeps docs, history and the developer's journal together; Vercel and Railway can each deploy from a subfolder (to verify at deploy). Stage order puts the deploy first, because it is the riskiest part, and the map before promotions, because the map is the riskiest feature.
Rejected: two repositories (harder to keep docs and versions in sync).
Revisit when: the client takes ownership of the code and wants separate repositories.

## 2026-12-15 — Backend: Django + Django REST Framework (DRF)
Why: the developer knows DRF well (stated reason); Django admin gives the admin panel and change log the TZ requires without writing one; django-modeltranslation covers uz/ru content fields (RESEARCH.md section 3). Works behind the Next.js frontend as a JSON API.
Rejected: FastAPI (no built-in admin; we would write or integrate one: more work for a 1–2 week deadline).
Revisit when: the API needs heavy async or real-time features, or the admin cannot meet the tenant-cabinet needs in stage 2.

## 2026-12-15 — Frontend: Next.js; deploy: Vercel (frontend), Railway (backend), Neon (database)
Why: the developer decided (developer's instruction overrides my Phase 2 recommendation of a Django monolith). Matches the client's TZ suggestion (Next.js/React, PostgreSQL) and gives SSR for SEO. Neon free Postgres has no expiry (1 GB, checked 2026-12-15).
Rejected: Django monolith with server-rendered templates (my recommendation: one project, admin built in, fewer moving parts); Render (free Postgres expires in 30 days, free web sleeps).
Revisit when: the 1–2 week deadline is at risk (two deployed projects cost more setup), or Vercel Hobby / Railway free limits block the client demo (see OPEN_QUESTIONS #19, #20).
Consequences to plan in Phase 3: two codebases (Next.js + Python API), CORS and API contract, uz/ru routing in Next.js, admin panel still needs a place (Django admin on the Python side, if Django is chosen), map SVG now lives in React.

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
