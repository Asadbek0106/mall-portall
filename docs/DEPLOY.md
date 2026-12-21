# Deploy

> Faza 5. Boshqa odam shu fayl bo'yicha loyihani noldan ishga tushira olishi kerak.

- **Jonli havola:** backend — https://mall-portall-production.up.railway.app (`/health`); sayt va admin panel — hali deploy qilinmagan (Vercel)
- **Hosting:** backend Railway (dasturchi deploy qildi, 2026-12-21); frontend va admin — Vercel (reja); baza — Neon (qaror 2026-12-15)
- **Kerakli environment o'zgaruvchilar:** (`.env.example` ga qarang, haqiqiy qiymatlarni yozmang)

## Qadamlar
1.

## Admin panel (Stage 12–13; deploy qilinganda)
1. Admin ilovasi (`admin/`) alohida Next.js loyiha sifatida deploy qilinadi (masalan, ikkinchi Vercel loyihasi, root: `admin/`). Unda faqat `API_URL=https://<backend domeni>` (NEXT_PUBLIC_ siz) kerak: `/api/admin/*` va `/media/*` shu manzilga proxy qilinadi.
2. Backend (Railway) da `CSRF_TRUSTED_ORIGINS` ga admin domenini qo'shing (masalan `https://admin.<domen>`). Sabab: brauzer `Origin: https://admin.<domen>` yuboradi, proxy uni o'zgartirmaydi; ro'yxatda bo'lmasa har bir POST/PATCH 403 (CSRF) qaytaradi.
3. Fayllar (rasm, banner, SVG reja) — Railway diskida (qaror 2026-12-21, OPEN_QUESTIONS #46):
   - Backend servisiga volume ulang, mount path: `/app/media`.
   - O'zgaruvchilar: `MEDIA_ROOT=/app/media`, `SERVE_MEDIA=true` (Django `/media/` ni o'zi beradi), `RAILWAY_RUN_UID=0` — disk `root` nomidan ulanadi, bizning image esa `appuser` bilan ishlaydi; busiz yuklash "Permission denied" beradi (Railway hujjati).
   - Cheklovlar (docs.railway.com/reference/volumes, 2026-12-21): Free 0.5 GB, Hobby 5 GB; volume bilan replica bo'lmaydi; har redeployda qisqa uzilish; build va pre-deploy vaqtida disk ulanmagan.
   - Tekshirish: panelda do'konga rasm yuklang → saytda ko'rinadi → backendni Redeploy qiling → rasm hali ham ko'rinadi.
   - Zaxira: servis sozlamalarida Backups (qo'lda yoki jadval bilan); qaysi rejada ishlashi hujjatda yozilmagan — dashboardda tekshiring.
   - Ko'chirish (kattaroq serverga): `railway ssh` bilan `/app/media` ni arxivlab oling va yangi serverdagi `MEDIA_ROOT` ga qo'ying; bazadagi yo'llar (`stores/...`, `plans/...`) o'zgarmaydi.
4. `NUM_PROXIES=1` — kirish/2FA rate limiti haqiqiy IP ni ko'rishi uchun. Admin so'rovlari brauzer → Vercel (admin) → Railway → Django yo'lidan keladi, shuning uchun deploydan keyin bir marta tekshiring: Railway loglarida `X-Forwarded-For` va `REMOTE_ADDR` ni ko'ring; agar ro'yxatning oxirgi manzili Vercel serveri bo'lsa, `NUM_PROXIES=2` qo'ying va limit haqiqiy IP ni ko'rayotganini qayta tekshiring (mustaqil ko'rik M2, 2026-12-19).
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
Tashqaridan ko'rinmaydi (dashboard/loglarda dasturchi tekshiradi): volume va `SERVE_MEDIA`, pre-deploy `migrate`, superadmin, `NUM_PROXIES` (X-Forwarded-For).

## Serverda superadmin, rollar va xodimlar (Railway)
Manbalar: kod (`accounts/roles.py`, `accounts/apps.py`, `adminapi/views.py` UserViewSet, `adminapi/serializers.py`), Railway hujjatlari (docs.railway.com/guides/pre-deploy-command, /guides/cli, /cli/run; 2026-12-21 o'qildi).

1. **Migratsiya deploydan oldin.** Production image `gunicorn` ni ishga tushiradi, `migrate` ni emas (`backend/Dockerfile`). Railway servis sozlamalarida pre-deploy command: `python manage.py migrate`. U build va deploy orasida, alohida konteynerda, servis o'zgaruvchilari bilan ishlaydi; xato bersa deploy to'xtaydi (eski versiya ishlayveradi). Volume ulanmaydi — `migrate` ga kerak emas.
2. **Rollar (guruhlar) o'zi yaratiladi.** Har `migrate` dan keyin `sync_roles` ishlaydi: "Kontent-menejer", "Analitik", "Ijarachi" guruhlari va ularning ruxsatlari `accounts/roles.py` dagi jadvaldan qayta yoziladi. Ruxsatlarni `/admin/` da qo'lda belgilamang: keyingi deployda o'chadi. Ruxsatni o'zgartirish = `roles.py` ni o'zgartirish + test + deploy. Qo'lda tekshirish: `python manage.py sync_roles`.
3. **Birinchi superadmin — bir marta, qo'lda.** `railway ssh` (servis konteyneri ichida shell; buyruqni Railway dashboard'dagi "Copy SSH Command" dan oling), keyin `python manage.py createsuperuser`. Parolni o'zingiz terasiz, u hech qayerda saqlanmaydi. `railway run` buyruqni **sizning kompyuteringizda** Railway o'zgaruvchilari bilan ishga tushiradi: `DATABASE_URL` production bazasiga qaraydi, ya'ni yozuv productionga tushadi, lekin kompyuteringizda shu Python va paketlar bo'lishi kerak. Bitta, oldindan aniq yo'l bo'lsin deb `railway ssh` ishlatamiz. Parolni Railway o'zgaruvchisiga yoki pre-deploy command'ga yozmang.
4. **Superadmin 2FA.** Admin domenida login → QR kodni authenticator ilovaga ulash → 10 ta tiklash kodini xavfsiz joyga saqlash (ular bir marta ko'rsatiladi). `/admin/` ga ham superadmin faqat shu kod bilan kiradi.
5. **Boshqa xodimlar — panel orqali, terminal kerak emas.** Panel → "Foydalanuvchilar" (faqat superadmin): login, ism, rol (superadmin / kontent-menejer / analitik) va boshlang'ich parol. Xodim birinchi kirishda o'z 2FA'sini ulaydi va "Hisobim" sahifasida parolni almashtiradi. Parolni xodimga shaxsan bering (OPEN_QUESTIONS #52). Rol o'zgarsa yoki xodim o'chirilsa, uning sessiyalari tugaydi; foydalanuvchi o'chirilmaydi, faolsizlantiriladi (audit tarixi saqlanadi). Telefon yo'qolsa: "Foydalanuvchilar" → 2FA ni tiklash.
6. **Ijarachilar** "Foydalanuvchilar" ro'yxatida emas. Bot orqali: panel → "Ijarachilar" → taklif kodi, ijarachi botga `/ijarachi KOD` yozadi. `/admin/` dagi ijarachi kabineti uchun: superadmin `/admin/` da foydalanuvchi yaratib, unga do'kon bog'laydi (TenantAccount); bu kirishda 2FA yo'q (OPEN_QUESTIONS #40, #47).
7. **Tekshirish:** har rol bilan bir marta kiring — kontent-menejer "Foydalanuvchilar"ni ko'rmasligi, analitik faqat hisobotlarni ko'rishi kerak; "Audit" sahifasida yaratilgan foydalanuvchilar yozilgan bo'lishi kerak.

**Orqaga qaytarish:** noto'g'ri yaratilgan xodimni panelda faolsizlantiring. Superadmin parolini unutgan bo'lsa: `railway ssh` → `python manage.py changepassword <login>`.

## Telegram bot (Stage 6; deploy qilinganda)
1. Railway (backend) da `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET` (tasodifiy satr) va `SITE_URL=https://<sayt domeni>` ni qo'ying.
2. `python manage.py migrate` (bot jadvallari: `catalog.0003_product`, `bot.0001_initial`).
3. `python manage.py set_bot_webhook https://<backend domeni>` — webhook, buyruqlar menyusi va Mini App menyu tugmasi ("📱 Mini App" → `SITE_URL/uz`) o'rnatiladi.
4. Tekshirish: botga `/start` yozing; Railway loglarida xato yo'qligini ko'ring.

**Orqaga qaytarish (rollback):** `python manage.py set_bot_webhook --delete` botni to'xtatadi (sayt ishlayveradi); yoki `TELEGRAM_BOT_TOKEN` ni bo'shating (webhook 404 qaytaradi). Kodni oldingi versiyaga qaytarganda migratsiyalarni ham qaytaring: `python manage.py migrate bot zero` va `python manage.py migrate catalog 0002`.
5. Mini App: Telegramda xabar maydoni chapidagi "📱 Mini App" tugmasini bosing — sayt Telegram ichida ochilishi, Orqaga tugmasi ishlashi va til botdagidek bo'lishi kerak. Frontend (Vercel) da `API_URL` bo'lishi kifoya (`/api/miniapp` uni ishlatadi).
