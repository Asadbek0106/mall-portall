# Deploy

> Faza 5. Boshqa odam shu fayl bo'yicha loyihani noldan ishga tushira olishi kerak.

- **Jonli havola:** sayt https://www.mallportal.uz (`mallportal.uz` → 308 → `www`), admin panel https://admin.mallportal.uz, backend https://api.mallportal.uz (`/health`) — dasturchi xabari 2026-12-22, tashqaridan tekshirildi
- **Hosting:** backend Railway; sayt va admin panel Vercel; baza Neon (qaror 2026-12-15)
- **Kerakli environment o'zgaruvchilar:** (`.env.example` ga qarang, haqiqiy qiymatlarni yozmang)

## Qadamlar
Noldan ishga tushirish, shu tartibda. Tartib muhim: backendga baza kerak, sayt va panelga backend manzili kerak. Kerakli hisoblar: GitHub, Neon, Railway, Vercel, domen, Telegram (@BotFather). Maxfiy qiymatlar faqat dashboardlarga yoziladi, faylga ham, chatga ham emas.

**1. Baza (Neon).** Yangi loyiha yarating, ulanish satrini (`postgres://...`) oling. U faqat Railway'dagi `DATABASE_URL` ga yoziladi.

**2. Backend (Railway).** GitHub repodan servis yarating.
- Settings → Root Directory: `backend`. Railway shu papkadagi `Dockerfile` ning oxirgi bosqichini (`prod`) yig'adi.
- Pre-deploy command: `python manage.py migrate`. Jadvallar va rollar shu yerda yaratiladi; xato bersa deploy to'xtaydi.
- Volume ulang, mount path aynan `/app/media`. Busiz yuklangan rasmlar har deployda o'chadi.
- O'zgaruvchilar:

| Nomi | Qiymati |
|---|---|
| `SECRET_KEY` | tasodifiy uzun satr (buyrug'i `.env.example` da) |
| `DATABASE_URL` | Neon ulanish satri |
| `ALLOWED_HOSTS` | `api.<domen>`; Railway healthcheck yoqilsa, `healthcheck.railway.app` ham |
| `CSRF_TRUSTED_ORIGINS` | `https://api.<domen>,https://admin.<domen>` |
| `SITE_URL` | `https://www.<domen>` |
| `FRONTEND_REVALIDATE_URL` | `https://www.<domen>/api/revalidate` |
| `REVALIDATE_SECRET` | tasodifiy satr, saytdagi (Vercel) bilan bir xil |
| `MEDIA_ROOT`, `SERVE_MEDIA`, `RAILWAY_RUN_UID` | `/app/media`, `true`, `0` |
| `PANEL_PROXY_SECRET` | tasodifiy satr, panel (Vercel, 2-loyiha) bilan bir xil. Busiz panelga kirish limiti hamma xodimga umumiy |
| `CLIENT_IP_HEADER` | qo'ymang: Railway'da kod o'zi `X-Real-IP` ni oladi. Faqat boshqa hostda kerak ("Admin panel" 4-band) |
| `APP_VERSION` | `VERSION` faylidagi raqam, har relizda yangilanadi |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET` | bot yoqilganda (6-qadam) |
| `HSTS_SECONDS`, `API_DOCS_PUBLIC` | ixtiyoriy; standart 3600 va yopiq |

- `DEBUG` ni qo'ymang: standart qiymati `false`.
- Domen: `api.<domen>`. Tekshirish: `https://api.<domen>/health` → `{"status": "ok", ...}`.

**3. Sayt (Vercel, 1-loyiha).** Repo, Root Directory: `frontend`. O'zgaruvchilar: `API_URL=https://api.<domen>`, `SITE_URL=https://www.<domen>`, `REVALIDATE_SECRET` (backenddagi bilan bir xil). Domen: `www.<domen>`, `<domen>` esa unga yo'naltiriladi. Hech biriga `NEXT_PUBLIC_` qo'shmang: bunday qiymat brauzerga chiqadi.

**4. Panel (Vercel, 2-loyiha).** Xuddi shu repo, Root Directory: `admin`. O'zgaruvchilar: `API_URL=https://api.<domen>`, `PANEL_PROXY_SECRET` (backenddagi bilan bir xil). Domen: `admin.<domen>`. Panel tashrif buyuruvchi manzilini va kalitni faqat Vercel'da yuboradi (Vercel o'zi qo'yadigan `VERCEL` o'zgaruvchisi bo'yicha; Settings → Environment Variables'da "Automatically expose System Environment Variables" yoqiq qolsin), boshqa hostda (Docker `prod`) ikkalasi ham yuborilmaydi va login limiti hamma xodimga umumiy bo'ladi.

**5. Birinchi superadmin.** Pastdagi "Serverda superadmin, rollar va xodimlar" bo'limi. Bo'sh bazaga namuna ma'lumot kerak bo'lsa: `railway ssh` → `python manage.py seed_demo` (faqat demo uchun, haqiqiy markazda ishlatmang).

**6. Telegram bot va Mini App.** Pastdagi "Telegram Mini App — productionda yoqish" bo'limi.

**7. Test yiqilsa deploy ketmasin.** Pastdagi "CI" bo'limi.

**8. Yakuniy tekshiruv:** `/health` versiyasi to'g'ri → sayt uz/ru ochiladi → panelga 2FA bilan kirish → aksiya qo'shilsa saytda chiqadi → panelda yangi do'kon e'lon qilinsa, uning sahifasi darrov ochiladi → rasm yuklab, Redeploy qilinsa, rasm qoladi → botga `/start`.
   - Login limiti (OPEN_QUESTIONS #62): `curl -H "X-Real-IP: 1.2.3.4" https://api.<domen>/api/admin/auth/login -X POST` ni 11 marta yuboring: soxta header bilan ham 11-chisi 429 bo'lsa, Railway headerni almashtiradi. Panel orqali `POST https://admin.<domen>/API/admin/auth/login` (katta harf) 403 (CSRF) yoki 429 qaytarishi kerak, 404 yoki sahifa emas; Railway loglarida bu urinish xodimning manzili bilan sanalgan bo'lsin.

## CI: test yiqilsa deploy ketmasin
`.github/workflows/ci.yml` har `main` push'ida va har pull request'da ishlaydi: backend testlari (haqiqiy PostgreSQL 17 bilan) va migratsiya tekshiruvi, sayt va panelning tip tekshiruvi va testlari, hujjat formati. Faylning o'zi deployni **to'xtatmaydi**, buni ikki joyda bir marta yoqish kerak (birinchi CI ishga tushgandan keyin):
1. **Railway** → backend servisi → Settings → **Wait for CI** ni yoqing. Workflow xato bersa, deploy o'tkazib yuboriladi (docs.railway.com/guides/github-autodeploys, 2026-12-22).
2. **Vercel** → ikkala loyihada: Project Settings → Build and Deployment → **Deployment Checks** → Add Checks → GitHub Checks → `backend`, `next (frontend)`, `next (admin)`. Tekshiruv o'tmaguncha yangi versiya domenga ulanmaydi (vercel.com/docs/deployment-checks, 2026-12-22). Hujjatda qaysi tarifda borligi yozilmagan: bo'lim ko'rinmasa, shu yerga yozib qo'ying.

Narx: private repo uchun GitHub Free oyiga $12 lik hisoblash vaqti beradi, public repo uchun bepul (docs.github.com, 2026-12-22).

## Orqaga qaytarish (rollback)
Belgi: deploydan keyin `/health` 200 emas, sayt yoki panel ochilmaydi, yoki asosiy ish (qidiruv, kirish, ariza) buzilgan. **Avval orqaga qayting, sababni keyin qidiring.**

| Qism | Qanday |
|---|---|
| Backend (Railway) | Deployments → oxirgi ishlagan deploy → ⋮ → **Rollback**. Image ham, o'zgaruvchilar ham o'sha paytdagisiga qaytadi, ya'ni `APP_VERSION` ham. Tarifning saqlash muddatidan eski deployga qaytib bo'lmaydi |
| Sayt va panel (Vercel, har biri alohida) | Loyiha → Production Deployment → **Instant Rollback**. Hobby tarifida faqat bitta oldingi deployga. Environment o'zgaruvchilari qaytmaydi |
| Bot | `railway ssh` → `python manage.py set_bot_webhook --delete`: bot to'xtaydi, sayt ishlayveradi |
| Ma'lumot (Neon) | Backup & Restore → Restore from history. Free tarifda faqat oxirgi 6 soat. **Butun bazani** o'sha vaqtga qaytaradi: undan keyingi arizalar va tahrirlar joriy bazadan yo'qoladi, Neon eski holatni `..._old_...` branch'ida saqlaydi |
| Rasmlar (Railway volume) | Servis → Backups → Restore. Zaxira oldindan yoqilgan bo'lishi kerak |
| Do'konlar importi (panel → Do'konlar → Import) | Importdan **oldin** jonli API'dan (faqat GET) o'sha ustunlar bilan zaxira CSV oling va xatoda uni xuddi shu sahifada import qiling: faqat fayldagi ustunlar qaytadi, boshqa do'kon va maydonlarga tegilmaydi. 1.14.0 uchun: `mall-portal-import/jonli-zaxira-2026-12-26.csv` (repodan tashqarida; 60 do'konning jonli tovarlari va tavsiflari, 2026-12-26). Eski `tovar-turlari-import-oldin-2026-12-26.csv` qaytarish uchun yaramaydi: unda tavsif yo'q, tovarlari ham jonlidagidan farq qiladi |

Bilish shart:
- **Tartib.** Yangi versiya yangi API manzili qo'shgan bo'lsa, avval sayt/panelni, keyin backendni qaytaring.
- **Vercel rollback'dan keyin yangi push domenga chiqmaydi**: avtomatik ulash o'chadi. Tuzatilgan versiya tayyor bo'lgach, Production Deployment → Manage dan rollback'ni bekor qiling yoki yangi deployni Promote qiling.
- **Migratsiyani qaytarmang.** Kod rollback'i bazaga tegmaydi. Hozirgacha 1.11.0 → 1.13.0 orasidagi yagona migratsiya (`bot.0004_news_seen`) faqat yangi jadval qo'shadi, eski kod uni sezmaydi. `migrate bot zero` kabi buyruq **hamma ijarachi va arizalarni o'chiradi**, productionda ishlatmang.
- **Git'da ham qaytaring:** `git revert <commit>` va push. Aks holda keyingi push buzuq kodni yana olib chiqadi.
- **Tekshirish:** `/health` versiyasi, sayt uz/ru, panelga kirish, botga `/start`.

Manbalar (2026-12-22 o'qildi): docs.railway.com/guides/deployment-actions, docs.railway.com/reference/backups, vercel.com/docs/instant-rollback, neon.com/docs/postgres/backup-restore/history-window. Production'da rollback **sinab ko'rilmagan**.

## Admin panel (Stage 12–13; deploy qilinganda)
1. Admin ilovasi (`admin/`) alohida Next.js loyiha sifatida deploy qilinadi (masalan, ikkinchi Vercel loyihasi, root: `admin/`). Unda `API_URL=https://<backend domeni>` va `PANEL_PROXY_SECRET` (ikkalasi ham NEXT_PUBLIC_ siz) kerak: `/api/admin/*` va `/media/*` shu manzilga proxy qilinadi.
2. Backend (Railway) da `CSRF_TRUSTED_ORIGINS` ga admin domenini qo'shing (masalan `https://admin.<domen>`). Sabab: brauzer `Origin: https://admin.<domen>` yuboradi, proxy uni o'zgartirmaydi; ro'yxatda bo'lmasa har bir POST/PATCH 403 (CSRF) qaytaradi.
3. Fayllar (rasm, banner, SVG reja) — Railway diskida (qaror 2026-12-21, OPEN_QUESTIONS #46):
   - Backend servisiga volume ulang, mount path: `/app/media`.
   - O'zgaruvchilar: `MEDIA_ROOT=/app/media`, `SERVE_MEDIA=true` (Django `/media/` ni o'zi beradi), `RAILWAY_RUN_UID=0` — disk `root` nomidan ulanadi, bizning image esa `appuser` bilan ishlaydi; busiz yuklash "Permission denied" beradi (Railway hujjati).
   - Cheklovlar (docs.railway.com/reference/volumes, 2026-12-21): Free 0.5 GB, Hobby 5 GB; volume bilan replica bo'lmaydi; har redeployda qisqa uzilish; build va pre-deploy vaqtida disk ulanmagan.
   - Tekshirish: panelda do'konga rasm yuklang → saytda ko'rinadi → backendni Redeploy qiling → rasm hali ham ko'rinadi.
   - Zaxira: servis sozlamalarida Backups (qo'lda yoki jadval bilan); qaysi rejada ishlashi hujjatda yozilmagan — dashboardda tekshiring.
   - Ko'chirish (kattaroq serverga): `railway ssh` bilan `/app/media` ni arxivlab oling va yangi serverdagi `MEDIA_ROOT` ga qo'ying; bazadagi yo'llar (`stores/...`, `plans/...`) o'zgarmaydi.
4. **Rate limit haqiqiy IP ni ko'rishi (1.13.2).** Railway'da hech narsa sozlanmaydi: `RAILWAY_ENVIRONMENT_NAME` bor bo'lsa, kod Railway yozadigan `X-Real-IP` ni o'qiydi; eski `NUM_PROXIES` bunda ishlatilmaydi. Boshqa hostga ko'chsangiz, shu host mijoz IP sini qaysi headerda berishini uning hujjatidan toping va `CLIENT_IP_HEADER` (yoki `NUM_PROXIES`) ni qo'ying. Host mijoz yuborgan qiymatni almashtirmasa, headerga ishonmang.
   - Tekshirish (har host almashganda): `https://api.<domen>/api/admin/auth/recovery-codes` ga 11 marta bo'sh POST yuboring. Birinchi 10 tasi 403, 11-si **429** bo'lishi kerak. Hisoblagich kirish limitidan alohida, shu manzildan parol almashtirish 15 daqiqa to'xtaydi.
   - **Panel orqali (1.13.3).** Kalit yasash: `python -c "import secrets; print(secrets.token_urlsafe(32))"`. Qiymatni Railway va panelning Vercel loyihasiga `PANEL_PROXY_SECRET` nomi bilan qo'ying, keyin panelni qayta deploy qiling. Tartib muhim emas: ikkalasi mos kelguncha limit umumiy bo'ladi, kirish ishlayveradi. Tekshirish: `https://admin.<domen>/api/admin/auth/recovery-codes` ga 11 marta POST → 11-si 429; shundan keyin boshqa tarmoqdan (masalan telefon interneti) bitta POST → 403, 429 emas.
4a. Rate limit hisoblagichlari bazadagi `cache_table` jadvalida (hamma gunicorn worker'lar uchun umumiy). Jadvalni `python manage.py migrate` yaratadi (`accounts.0002_cache_table`), alohida qadam kerak emas.
4b. HTTPS: `DEBUG=false` da Django http so'rovlarni https ga yo'naltiradi (`/health` bundan mustasno, ichki health check uchun). HSTS bir soatdan boshlanadi (`HSTS_SECONDS=3600`, Railway va ikkala Vercel loyihasida). Jonli sayt https da to'liq ishlashini tekshirgach `HSTS_SECONDS=31536000` qiling. Qaytarish: `HSTS_SECONDS=0` (brauzerlar eski qiymatni u tugaguncha eslab qoladi, shuning uchun avval kichik qiymat).
5. Tekshirish: admin domenida kirish → 2FA ulash → Do'konlar ro'yxati ochiladi; begona `Origin` bilan POST 403 qaytaradi.

**Orqaga qaytarish:** admin loyihasini Vercel'da oldingi deploy'ga "Promote" qiling; backendga tegmaydi. Admin API'ni yopish kerak bo'lsa, `CSRF_TRUSTED_ORIGINS` dan admin domenini olib tashlang (o'qish ishlaydi, yozish to'xtaydi).

## Backend tekshiruvi — 2026-12-21 (tashqaridan, faqat GET so'rovlar)
| Tekshiruv | Natija |
|---|---|
| `GET /health` | 200 `{"status": "ok", "version": "dev"}` — `APP_VERSION` qo'yilmagan |
| Kod versiyasi | 1.9.0 (sxemada `AdminHomeBanner` bor) |
| `DEBUG` | o'chiq: 404 oddiy "Not Found" sahifa, HSTS sarlavhasi bor |
| http → https | 301; HSTS `max-age=3600`, nosniff, `X-Frame-Options: DENY` |
| HTTP Basic sarlavhasi | e'tiborsiz (200), 1.9.0 tuzatishi ishlaydi |
| `/static/` (WhiteNoise) | 200 |
| `/admin/login/` | 200 |
| `/api/docs/`, `/api/schema/` | 200 hammaga — Railway'da `API_DOCS_PUBLIC=true` qo'yilgan bo'lishi kerak (standart: faqat xodimlar) |
| Ma'lumot | baza bo'sh: `/api/stores` `[]`, `/api/floors` `[]`, `/api/mall` 404 "not filled in yet"; jadvallar bor (migrate ishlagan) |
| `/media/` | tekshirib bo'lmadi: fayl hali yo'q |
Tashqaridan ko'rinmaydi (dashboard/loglarda dasturchi tekshiradi): volume va `SERVE_MEDIA`, pre-deploy `migrate`, superadmin.

## Serverda superadmin, rollar va xodimlar (Railway)
Manbalar: kod (`accounts/roles.py`, `accounts/apps.py`, `adminapi/views.py` UserViewSet, `adminapi/serializers.py`), Railway hujjatlari (docs.railway.com/guides/pre-deploy-command, /guides/cli, /cli/run; 2026-12-21 o'qildi).

1. **Migratsiya deploydan oldin.** Production image `gunicorn` ni ishga tushiradi, `migrate` ni emas (`backend/Dockerfile`). Railway servis sozlamalarida pre-deploy command: `python manage.py migrate`. U build va deploy orasida, alohida konteynerda, servis o'zgaruvchilari bilan ishlaydi; xato bersa deploy to'xtaydi (eski versiya ishlayveradi). Volume ulanmaydi — `migrate` ga kerak emas.
2. **Rollar (guruhlar) o'zi yaratiladi.** Har `migrate` dan keyin `sync_roles` ishlaydi: "Kontent-menejer", "Analitik", "Ijarachi" guruhlari va ularning ruxsatlari `accounts/roles.py` dagi jadvaldan qayta yoziladi. Ruxsatlarni `/admin/` da qo'lda belgilamang: keyingi deployda o'chadi. Ruxsatni o'zgartirish = `roles.py` ni o'zgartirish + test + deploy. Qo'lda tekshirish: `python manage.py sync_roles`.
3. **Birinchi superadmin — bir marta, qo'lda.** `railway ssh` (servis konteyneri ichida shell; buyruqni Railway dashboard'dagi "Copy SSH Command" dan oling), keyin `python manage.py createsuperuser`. Parolni o'zingiz terasiz, u hech qayerda saqlanmaydi. `railway run` buyruqni **sizning kompyuteringizda** Railway o'zgaruvchilari bilan ishga tushiradi: `DATABASE_URL` production bazasiga qaraydi, ya'ni yozuv productionga tushadi, lekin kompyuteringizda shu Python va paketlar bo'lishi kerak. Bitta, oldindan aniq yo'l bo'lsin deb `railway ssh` ishlatamiz. Parolni Railway o'zgaruvchisiga yoki pre-deploy command'ga yozmang.
4. **Superadmin 2FA.** Admin domenida login → QR kodni authenticator ilovaga ulash → 10 ta tiklash kodini xavfsiz joyga saqlash (ular bir marta ko'rsatiladi). `/admin/` ga ham superadmin faqat shu kod bilan kiradi.
5. **Boshqa xodimlar — panel orqali, terminal kerak emas.** Panel → "Foydalanuvchilar" (faqat superadmin): login, ism, rol (superadmin / kontent-menejer / analitik) va boshlang'ich parol. Xodim birinchi kirishda o'z 2FA'sini ulaydi va "Hisobim" sahifasida parolni almashtiradi. Parolni xodimga shaxsan bering (OPEN_QUESTIONS #52). Rol o'zgarsa yoki xodim o'chirilsa, uning sessiyalari tugaydi; foydalanuvchi o'chirilmaydi, faolsizlantiriladi (audit tarixi saqlanadi). Telefon yo'qolsa: "Foydalanuvchilar" → 2FA ni tiklash.
6. **Ijarachilar** "Foydalanuvchilar" ro'yxatida emas. Bot orqali: panel → "Ijarachilar" → taklif kodi, ijarachi botga `/ijarachi KOD` yozadi. Keyin Mini App'da "Kabinet" ochiladi: login va parol yo'q, Telegram imzosi tekshiriladi. Ketgan xodimni panel → "Ijarachilar" da uzing, kabineti darhol yopiladi. **1.10.0 dan oldin `/admin/` ga login bilan kirgan ijarachi bo'lsa:** eski login endi ishlamaydi, unga ham taklif kodi bering (superadmin eski loginlarni `/admin/` → Foydalanuvchilar ro'yxatida "Eski ijarachi logini" ustunida ko'radi). Yangi env o'zgaruvchisi kerak emas.
7. **Tekshirish:** har rol bilan bir marta kiring — kontent-menejer "Foydalanuvchilar"ni ko'rmasligi, analitik faqat hisobotlarni ko'rishi kerak; "Audit" sahifasida yaratilgan foydalanuvchilar yozilgan bo'lishi kerak.

**Orqaga qaytarish:** noto'g'ri yaratilgan xodimni panelda faolsizlantiring. Superadmin parolini unutgan bo'lsa: `railway ssh` → `python manage.py changepassword <login>`.

## Telegram Mini App — productionda yoqish (2026-12-22)
Kod tayyor (Stage 7, 1.2.0): Mini App = sayt, Telegram ichida ochiladi. Kod o'zgarishi kerak emas, faqat sozlamalar. Production bazasiga hech qanday buyruq kerak emas (`set_bot_webhook` faqat Telegram API ni chaqiradi).

Hozirgi holat (tashqaridan, 2026-12-22):
- `GET https://api.mallportal.uz/api/telegram/webhook` → 404. Kodda 404 faqat `TELEGRAM_BOT_TOKEN` yoki `TELEGRAM_WEBHOOK_SECRET` bo'sh bo'lsa qaytadi, ya'ni bot Railway'da hali yoqilmagan.
- `https://www.mallportal.uz/robots.txt` va `sitemap.xml` hali `https://mall-portall.vercel.app` ni ko'rsatadi: Vercel (frontend) dagi `SITE_URL` eski.

Qadamlar:
1. Railway (backend) o'zgaruvchilari: `TELEGRAM_BOT_TOKEN` (@BotFather dan), `TELEGRAM_WEBHOOK_SECRET` (tasodifiy satr: A-Z a-z 0-9 _ -), `SITE_URL=https://www.mallportal.uz`.
   - Aynan `www` bilan: `mallportal.uz` boshqa manzilga yo'naltiradi. Telegram Bot API 10.2 (2026-07-14): Mini App metodlari "original Mini App domain" dan boshqa origin'da ishlamaydi (core.telegram.org/bots/api-changelog). Yo'naltirishdan keyin origin `www` bo'ladi, shuning uchun Mini App manzili ham to'g'ridan-to'g'ri `www` bo'lsin. ("Original domain" ning aniq ta'rifi hujjatda yo'q.)
2. Vercel (frontend): `SITE_URL=https://www.mallportal.uz` → Redeploy (sitemap, robots va havolalar to'g'rilanadi).
3. Railway redeploydan keyin: `railway ssh` → `python manage.py set_bot_webhook https://api.mallportal.uz`. Kutilgan javob: "Webhook and commands set. Mini App menu button set."
4. Tekshirish:
   - `curl -i https://api.mallportal.uz/api/telegram/webhook` → 405 (bot yoqilgan; 404 = o'zgaruvchilar yo'q).
   - Telegramda botga `/start` → javob keladi; xabar maydoni chapidagi "📱 Mini App" tugmasi sayt bosh sahifasini ochadi.
   - Mini App ichida: til botdagi tanlovga o'tadi, Orqaga tugmasi ishlaydi, xarita va do'kon sahifasi ochiladi, "Xaritada ko'rish" tugmasi to'g'ri do'konni ko'rsatadi.
   - Android, iOS va Telegram Desktop'da bir martadan (Stage 7 ning oxirgi bandi).
   - Railway loglarida `Telegram call failed` yoki `Bot update failed` yo'qligi.
5. @BotFather'da qo'shimcha sozlash Mini App'ni ochish uchun shart emas: menyu tugmasini bot o'zi `setChatMenuButton` bilan qo'yadi (core.telegram.org/bots/webapps). "Main Mini App" (profildagi "Launch app" tugmasi, `t.me/<bot>?startapp` havolasi) ixtiyoriy.

**Orqaga qaytarish:** `railway ssh` → `python manage.py set_bot_webhook --delete` (bot to'xtaydi, sayt ishlayveradi) yoki Railway'da `TELEGRAM_BOT_TOKEN` ni bo'shating.

**Natija (2026-12-22):** bot @mall_portal_bot yoqildi (dasturchi). Tashqaridan: webhook GET → 405, `robots.txt` va `sitemap.xml` endi `https://www.mallportal.uz`. Telegram Desktop va Android'da bot va Mini App ishlaydi (dasturchi skrinshotlari). iOS hali sinalmagan.
- Dasturchi xabari (2026-12-22): Railway'da `APP_VERSION` qo'yildi (skrinshotda Variables ro'yxatida; `MEDIA_ROOT`, `RAILWAY_RUN_UID`, `SERVE_MEDIA` ham bor), superadmin yaratildi.
- Tashqaridan: `/health` hali `"version": "dev"` — o'zgaruvchi qo'shilgandan keyin servis qayta deploy qilinmagan bo'lishi mumkin (Railway o'zgaruvchini yangi deployda o'qiydi). Redeploydan keyin qayta tekshiring.
- Volume: o'zgaruvchilar bor, lekin volume ulanganini tashqaridan tekshirib bo'lmadi — bazada hali `/media/` fayl yo'q (`/api/stores`, `/api/floors`, `/api/banners`). Tekshirish: panelda rasm yuklash → saytda ko'rinadi → Redeploy → hali ko'rinadi.

## Yuklangan rasm 404 beradi (2026-12-22)
O'lchov (faqat o'qish): 7-aksiyaning `banner_url` i bazada bor, `api.mallportal.uz/media/promotions/promo-7-2bc823fcab55.jpg` esa 404 (6 martadan 6 tasi). `/media` → 301, ya'ni `SERVE_MEDIA` yoqilgan va Django yo'lga javob beryapti; u o'chiq bo'lsa 404 bo'lardi (lokal solishtirildi). Panel fayl yo'lini bazaga faqat fayl diskka yozilgach saqlaydi. **Xulosa:** fayl yozilgan, keyin yo'qolgan. Eng ehtimoliy sabab — `/app/media` ga volume ulanmagan (konteyner diski har deployda tozalanadi); buni faqat Railway dashboardi tasdiqlaydi.
1. Railway → backend servisi: volume bormi va mount path aynan `/app/media` mi? Yo'q bo'lsa ulang (yuqorida, 3-band).
2. Redeploy tugagach rasmni panelda qayta yuklang: eski fayl tiklanmaydi.
3. Yana Redeploy qiling va rasm manzilini oching: 200 bo'lsa, disk doimiy.

**Holat (2026-12-22, 1.11.0 dan keyin):** rasm qayta yuklangan, `promo-7-423770675607.jpg` → 200. Disk doimiyligi keyingi deploydan keyin bilinadi.

**Holat (2026-12-22, 1.13.0 deployidan keyin):** o'sha fayl yana 404 (4/4), bazadagi yo'l o'zgarmagan. Ya'ni fayl deployda o'chgan: `MEDIA_ROOT` papkasi doimiy diskda emas. Volume ulanmaguncha rasm yuklash foydasiz.

## Fayl yuklash hajmi (2026-12-22)
Panel orqali yuklangan fayl brauzer → Vercel (admin) → Railway → Django yo'lidan o'tadi. O'lchov (login qilmasdan, `admin.mallportal.uz/api/admin/promotions/1/banner`, bazaga yozilmaydi): 3000 KB → Django 403; 4400 KB va 4700 KB → Vercel `502 ROUTER_EXTERNAL_TARGET_CONNECTION_ERROR`; to'g'ridan-to'g'ri `api.mallportal.uz` ga 4700 KB → Django 403. Ya'ni chegara Vercel'da. Shuning uchun rasm chegarasi 4 MB (`backend/adminapi/uploads.py`, `admin/lib/uploads.ts`). SVG reja (1 MB) va XLSX import (2 MB) bundan kichik.

## Telefonda ochilmagan holat (2026-12-22)
Dasturchi 14:05 da sayt va panel telefon brauzerida ochilmasligini, 15:26 da esa ishlayotganini aytdi. Orada jonli kod o'zgarmagan (`main` push qilinmagan), DNS zonasi ham o'zgarmagan (SOA raqami 2026122109 o'sha-o'sha). **Sabab tasdiqlanmagan:** telefondagi xato matni olinmagan. Ehtimoliy sabab — telefon yoki operator eski DNS javobini keshda saqlagan: zona 2026-12-21 da o'zgargan, `www` yozuvining TTL i 4 soat, "topilmadi" javobi 24 soatgacha saqlanishi mumkin.
Takrorlansa: xato ekranini suratga oling (`DNS_PROBE_...` = DNS, `ERR_CONNECTION_...` = tarmoq, `ERR_CERT_...` = sertifikat), keyin Wi-Fi va mobil internetda solishtiring.

`/health` dagi versiya `APP_VERSION` o'zgaruvchisidan olinadi, koddan emas: raqam yangi bo'lsa ham kod eski bo'lishi mumkin.

## Telegram bot (Stage 6; deploy qilinganda)
1. Railway (backend) da `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET` (tasodifiy satr) va `SITE_URL=https://<sayt domeni>` ni qo'ying.
2. `python manage.py migrate` (bot jadvallari: `catalog.0003_product`, `bot.0001_initial`).
3. `python manage.py set_bot_webhook https://<backend domeni>` — webhook, buyruqlar menyusi va Mini App menyu tugmasi ("📱 Mini App" → `SITE_URL/uz`) o'rnatiladi.
4. Tekshirish: botga `/start` yozing; Railway loglarida xato yo'qligini ko'ring.

**Orqaga qaytarish (rollback):** `python manage.py set_bot_webhook --delete` botni to'xtatadi (sayt ishlayveradi); yoki `TELEGRAM_BOT_TOKEN` ni bo'shating (webhook 404 qaytaradi). Migratsiyalarni qaytarmang: `migrate bot zero` hamma ijarachi va arizalarni o'chiradi (yuqoridagi "Orqaga qaytarish").
5. Mini App: Telegramda xabar maydoni chapidagi "📱 Mini App" tugmasini bosing — sayt Telegram ichida ochilishi, Orqaga tugmasi ishlashi va til botdagidek bo'lishi kerak. Frontend (Vercel) da `API_URL` bo'lishi kifoya (`/api/miniapp` uni ishlatadi).
