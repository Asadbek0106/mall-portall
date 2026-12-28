# Arxitektura

> Versiya 0.1 · 2026-12-15 · Faza 3. Asos: `PRD.md` v0.4, `RESEARCH.md`, `decisions.md`.
> Hali tekshirilmagan joylar **TEKSHIRILADI** deb belgilangan: ularni tegishli stage da rasmiy hujjatdan tasdiqlaymiz.

## 1. Umumiy ko'rinish
```mermaid
flowchart LR
  V[Xaridor brauzeri] -->|HTML| FE[Next.js · Vercel]
  FE -->|server tomonida GET /api/...| BE[Django + DRF · Railway]
  A[Admin brauzeri] -->|/admin login| BE
  BE --> DB[(PostgreSQL · Neon)]
  BE -->|saqlanganda: revalidate so'rovi| FE
```
Asosiy g'oya: **xaridorning brauzeri backend ga murojaat qilmaydi.** Next.js sahifani serverda API dan olingan ma'lumot bilan tayyorlaydi va keshlaydi (ISR). Shuning uchun xaridor tomonda CORS kerak emas, backend ochiq zararli so'rovlardan kamroq ta'sirlanadi va sahifa tez ochiladi. Admin Django ning o'z admin sahifasida ishlaydi.

## 2. Stack
| Qatlam | Texnologiya | Qaror (decisions.md) |
|---|---|---|
| Frontend | Next.js (App Router), React, TypeScript | 2026-12-15 Next.js + Vercel/Railway/Neon |
| Backend | Django + Django REST Framework (DRF) | 2026-12-15 Django + DRF |
| Ikki til (baza) | django-modeltranslation (TEKSHIRILADI: joriy versiya) | 2026-12-15 Django + DRF |
| Ikki til (interfeys) | Next.js marshrutlash `/uz`, `/ru` + tarjima kutubxonasi (TEKSHIRILADI: next-intl va muqobillar) | Stage 2 da qaror |
| Database | PostgreSQL (Neon) | 2026-12-15 Next.js + Vercel/Railway/Neon |
| Xarita | Inline SVG + svg-pan-zoom | Stage 3 da qaror |
| Hosting | Vercel (frontend), Railway (backend), Neon (baza) | 2026-12-15 Next.js + Vercel/Railway/Neon |
| Auth | Django admin: login + parol; rollar Django guruhlari (`accounts/roles.py`, 2026-12-18); 2FA keyingi bosqich | 2026-12-15 Admin auth; 2026-12-18 Roles |
| Rendering | Server render + ISR (qayta tekshirish va tegishli o'zgarishda yangilash) | 2026-12-15 ISR |
| Dizayn | Ko'k va sariq palitra, 8-bo'lim | 2026-12-28 Navy and yellow palette |

## 3. Ma'lumotlar modeli
Har matn maydoni `_uz` va `_ru` qiymat saqlaydi (modeltranslation). Faqat ommaviy maydonlar ko'rsatilgan.

```mermaid
erDiagram
  BUILDING ||--o{ FLOOR : has
  FLOOR ||--o{ ZONE : has
  ZONE |o--o| STORE : "bir do'kon"
  STORE }o--o{ CATEGORY : in
  STORE ||--o{ PROMOTION : "ixtiyoriy"
  MALL_INFO {
    string address
    string working_hours
    string phone
    string telegram
  }
  BUILDING {
    string code "A-D, zona kodi va reja fayli boshida"
    string name
    int sort_order
  }
  FLOOR {
    int number "bino ichida noyob"
    string name
    string svg_file
  }
  ZONE {
    string code "SVG id bilan bir xil"
  }
  STORE {
    string slug
    string name
    text description
    string product_types
    string phone
    string telegram
    string working_hours
    string photo_url
    bool is_published
  }
  CATEGORY {
    string slug
    string name
  }
  PROMOTION {
    string title
    text conditions
    datetime starts_at
    datetime ends_at
    string banner_url
    bool is_published
  }
```
Qoidalar:
- `Zone.code` frontenddagi SVG elementining `id` iga teng (`B-2-03` = Chinor binosi, 2-qavat, 3-joy). Zonasi yo'q do'kon xaritada belgilanmaydi, ro'yxatda ko'rinadi (PRD 10.5).
- Bino (2026-12-17, dasturchi qarori "Sayt = 3D"): markaz 4 bino (Navroʻz, Chinor, Zarafshon, Gulshan) × 3 qavat. Demo ma'lumotning yagona manbai — `frontend/lib/demo3d/data.ts`; `scripts/export-demo-mall.mts` undan `demo_mall.json` (backend seed uchun) va 12 ta reja (`public/maps/<bino>-<qavat>.svg`) yasaydi. Shu sabab `/3d`, do'konlar ro'yxati va 2D xarita bir xil do'konlarni bir xil joyda ko'rsatadi; testlar buni tekshiradi.
- Aksiya faol: `is_published` va `starts_at ≤ hozir < ends_at`. Bu shart **API da** tekshiriladi, frontend ga ishonilmaydi (PRD M3).
- Do'kon `is_published=False` bo'lsa, API uni qaytarmaydi (tasdiqlanmagan ma'lumot ommaga chiqmaydi, PRD 10.4).
- `MALL_INFO` bitta yozuv (markaz ish vaqti, manzil, aloqa).
- Jurnal: avval Django admin ning o'z `LogEntry` si (kim, qachon, nima). Kerak bo'lsa `django-simple-history` (TEKSHIRILADI, Stage 5).
- Keyingi bosqich (hozir yo'q): `Product`, ijarachi foydalanuvchi va rollar (PRD F16, F17).

### 3.1 Rollar, ijarachi kabineti, analitika (1.3.0–1.4.0)

| Rol | Qanday | Ko'radi / o'zgartiradi |
|---|---|---|
| Superadmin | `User.is_superuser` | Hammasi, foydalanuvchilar, rollar |
| Kontent-menejer | guruh | catalog, promotions, mallinfo, tasdiqlash (`bot.Submission`), ijarachi kodlari, jurnal (faqat ko'rish) |
| Analitik | guruh | `analytics.Report` (Hisobotlar sahifasi) |
| Ijarachi | `bot.BotUser.tenant_store` (bir martalik kod bilan) | Mini App kabineti va bot: faqat o'z do'koni. Django akkaunti yo'q; eski `TenantAccount` loginlari hech narsa ochmaydi (1.10.0) |
| Tashrif buyuruvchi | akkaunt yo'q | ochiq sayt va API |

```mermaid
flowchart LR
  T[Ijarachi: Mini App kabineti yoki bot] -->|Submission pending| S[(bot.Submission)]
  T -->|narx: darhol, APPLIED| P[(Product)]
  S -->|Kontent-menejer: Tasdiqlash| R[review.approve]
  R --> P & PR[(Promotion)] & ST[(Store kontaktlari)]
  B[Brauzer] -->|/api/events| N[Next.js route, 60/min] -->|/api/events| D[(analytics.Event)]
  BOT[Bot qidiruv/kartochka] --> D
  D --> REP[Hisobotlar: kun/hafta/oy]
```

#### 3.1.1 Mini App ichidagi ijarachi kabineti (1.10.0)

```mermaid
sequenceDiagram
  participant M as Mini App (/uz/cabinet)
  participant N as Next.js /api/cabinet/*
  participant D as Django /api/telegram/cabinet/*
  M->>N: so'rov + X-Telegram-Init-Data (Telegram imzolagan)
  N->>D: faqat ruxsat etilgan yo'llar, 60/min bitta tashrifchiga
  D->>D: HMAC imzo + 24 soat → Telegram ID → BotUser.tenant_store
  D-->>M: 401 imzo yo'q/eski · 403 bog'lanmagan · 200 faqat o'z do'koni
```

| Yo'l (`/api/telegram/cabinet` dan keyin) | Nima |
|---|---|
| `GET` (bo'sh) | do'kon kontaktlari, mahsulotlar, aksiyalar |
| `PATCH /store` | kontaktlar → tasdiq |
| `POST /products`, `PATCH /products/{id}` | yangi mahsulot → tasdiq; narx darhol, mavjudlik → tasdiq |
| `POST /promotions`, `PATCH /promotions/{id}` | yangi aksiya va tahrir → tasdiq |
| `GET /requests?page=N` | yuborilganlar tarixi, 20 tadan |

Parol, cookie va token yo'q. Chegaralar: imzosi to'g'ri so'rovlar bitta Telegram ID ga 60/min; imzosizlari bitta manzilga 600/min (alohida hisob); tasdiq kutayotgan so'rov do'konga 50 tagacha. Javoblar `no-store`. Menyudagi "Kabinet" havolasi faqat qulaylik; ruxsatni har so'rovda Django tekshiradi.

### 3.2 Xodimlar admin paneli `admin/` (reja, 2026-12-18; Stage 10–15)

Manba: dasturchi topshirig'i 2026-12-18 ("ALOHIDA admin panel frontend'i"), TZ 3, 5, 6, 7, 8. Joylashuv qarori: `docs/decisions.md` (APPROVED, alohida ilova). Belgilar: **BOR** — kodda bor; **YO'Q** — qo'shiladi; **ASSUMPTION** — `docs/PRD.md` §16 va `OPEN_QUESTIONS` da.

**Komponentlar**

```mermaid
flowchart LR
  U[Xodim brauzeri<br/>superadmin, kontent-menejer, analitik] -->|HTML, /api/admin/*| A[admin/ Next.js<br/>port 3001]
  A -->|rewrite /api/admin/* — o'sha origin, cookie o'tadi| D[Django + DRF<br/>backend/]
  D --> DB[(PostgreSQL)]
  D --> F[(Fayllar: lokal volume / S3-mos saqlash)]
  T[Ijarachi: bot va Mini App kabineti] -->|Submission| D
  W[Ommaviy sayt frontend/] -->|GET /api/*| D
  W -->|reja SVG, rasmlar URL| F
```

- Brauzer faqat `admin/` manzilini ko'radi. Next.js `rewrites` `/api/admin/*` ni Django ga uzatadi, shuning uchun Django ning `sessionid` (httpOnly) va `csrftoken` cookie'lari birinchi tomon cookie'si; CORS va localStorage'dagi token yo'q (topshiriq talabi).
- Ruxsat faqat Django da tekshiriladi (topshiriq). `admin/` `GET /api/admin/me` dagi ruxsatlar bo'yicha faqat menyu va tugmalarni yashiradi.
- Ijarachi panelga kirmaydi (topshiriq): API `is_staff` va Ijarachi guruhida emasligini talab qiladi. Uning joyi — Mini App kabineti (3.1.1).

**Kirish oqimi (login + parol + TOTP)**

```mermaid
sequenceDiagram
  participant B as Brauzer (admin/)
  participant D as Django
  B->>D: GET /api/admin/auth/csrf (csrftoken cookie)
  B->>D: POST /auth/login {username, password} + X-CSRFToken
  D-->>B: 200 {otp: "required" | "setup"} — sessiya bor, lekin tasdiqlanmagan
  alt 2FA hali ulanmagan
    B->>D: GET /auth/otp/setup → QR (otpauth:// URI)
    B->>D: POST /auth/otp/confirm {code} → 10 ta tiklash kodi (bir marta ko'rsatiladi)
  else ulangan
    B->>D: POST /auth/otp/verify {code yoki tiklash kodi}
  end
  D-->>B: 200, sessiya OTP bilan tasdiqlangan (django-otp: request.user.is_verified())
  B->>D: boshqa /api/admin/* — IsStaffVerified + rol ruxsati
```

- Kutubxona: `django-otp` 1.8.1 (TOTP va tiklash kodlari uchun `StaticDevice`), QR uchun `qrcode` 8.3.1 (`docs/RESEARCH.md` §10).
- Login va OTP so'rovlari mavjud cheklov bilan (10 urinish / 15 daqiqa / IP, `config/ratelimit.py` kengaytiriladi). Login CSRF bilan himoyalanadi (DRF hujjati).
- Cookie: `HttpOnly` (sessiya), `Secure` (production'da allaqachon yoqilgan), `SameSite=Lax` (Django standarti). Sessiya muddati — ASSUMPTION A7.

**Sahifalar xaritasi** (`admin/app/[lang]/...`, `uz` asosiy, `ru`; ASSUMPTION A6)

| Yo'l | Modul (topshiriq) | Kim ko'radi |
|---|---|---|
| `/login`, `/login/otp`, `/login/setup` | Kirish, 2FA | hamma xodim |
| `/` | 1. Dashboard | hamma; har kim faqat o'z kartalarini (A3) |
| `/stores`, `/stores/new`, `/stores/[id]` | 2. Do'konlar | superadmin, kontent-menejer |
| `/floors`, `/floors/[id]` | 3. Qavatlar va xarita (SVG yuklash, zona ↔ do'kon, ko'rish) | superadmin, kontent-menejer |
| `/promotions`, `/promotions/new`, `/promotions/[id]` | 4. Aksiyalar | superadmin, kontent-menejer |
| `/moderation`, `/moderation/[id]` | 5. Moderatsiya (eski ↔ yangi) | superadmin, kontent-menejer |
| `/content` | 6. Kontent (biz haqimizda, manzil, ish vaqti, bannerlar, video) | superadmin, kontent-menejer |
| `/tenants` | 7. Ijarachilar (taklif havolasi, bog'langanlar) | superadmin, kontent-menejer |
| `/users`, `/users/[id]` | 8. Foydalanuvchilar va rollar | faqat superadmin |
| `/analytics` | 9. Analitika (grafik, CSV) | superadmin, analitik |
| `/audit` | 10. Audit jurnali | superadmin, kontent-menejer (A4) |
| `/account` | Parol, 2FA, tiklash kodlari | hamma xodim |

**API ro'yxati**

BOR (o'zgarmaydi): `GET /health`, `GET /api/floors`, `/api/categories`, `/api/stores`, `/api/stores/<slug>`, `/api/promotions` (faqat faol), `/api/mall`; `POST /api/events`; `POST /api/telegram/webhook`, `/api/telegram/miniapp`; `/api/schema/`, `/api/docs/`. Logika: `bot/review.py` (approve/reject), `analytics/reports.py` (hisobot), `catalog/content.py` (to'liqlik), `accounts/roles.py` (rollar).

BOR 2026-12-18 dan (Stage 12, kod: `backend/adminapi/`, `backend/audit/`; hammasi `/api/admin/`, sessiya + CSRF + OTP + rol). Farqlar quyida "Stage 12 natijasi" da:

| Guruh | Endpoint'lar | Ruxsat |
|---|---|---|
| Auth | `GET auth/csrf`, `POST auth/login`, `POST auth/logout`, `GET auth/otp/setup`, `POST auth/otp/confirm`, `POST auth/otp/verify`, `POST auth/password`, `POST auth/recovery-codes` | login'dan oldin / o'zi |
| Men | `GET me` (ism, rol, ruxsatlar ro'yxati) | xodim |
| Dashboard | `GET dashboard?period=` | rolga qarab kartalar |
| Bildirishnoma | `GET notifications` | tasdiq kutayotgan arizalar (`pending`), ko'rilmagan narx o'zgarishlari (`news`) va eng yangisi; panel har 30 soniyada so'raydi, sessiyani uzaytirmaydi (`config/sessions.py`). `POST notifications/seen` — xodim narxlarni ko'rdi (`bot.NewsSeen`) |
| Do'konlar | `GET/POST stores` (filtr: qavat, kategoriya, holat, q; sahifalash), `GET/PATCH/DELETE stores/{id}`, `POST/DELETE stores/{id}/photos` | catalog.*_store |
| Ma'lumotnomalar | `GET buildings`, `GET/POST/PATCH categories` | catalog |
| Qavatlar | `GET/POST floors`, `PATCH floors/{id}`, `POST floors/{id}/plan` (SVG, tozalanadi), `GET floors/{id}/zones`, `POST zones`, `PATCH zones/{id}` (do'kon bog'lash) | catalog.*_floor, *_zone |
| Aksiyalar | `GET/POST promotions` (holat: faol, boshlanmagan, tugagan, yashirin), `GET/PATCH/DELETE promotions/{id}`, `POST promotions/{id}/banner` | promotions.* |
| Moderatsiya | `GET submissions?status=&kind=&store=`, `GET submissions/{id}` (eski va yangi), `POST submissions/{id}/approve`, `POST submissions/{id}/reject {reason}` | bot.change_submission |
| Kontent | `GET/PATCH mall`, `GET/POST banners`, `PATCH/DELETE banners/{id}`, `POST banners/{id}/image` | mallinfo, yangi banner modeli |
| Ijarachilar | `GET/POST invites` (javobda t.me havola), `DELETE invites/{id}`, `GET tenants` (bog'langan bot foydalanuvchilari), `POST tenants/{id}/unlink` | bot.*_tenantinvite, change_botuser |
| Foydalanuvchilar | `GET/POST users`, `PATCH users/{id}` (rol, faol), `POST users/{id}/reset-2fa`, `POST users/{id}/logout-all` | faqat superadmin |
| Analitika | `GET analytics?period=&channel=`, `GET analytics.csv?...` | analytics.view_report |
| Audit | `GET audit?user=&from=&to=&object_type=&object_id=` | A4 |

**Yangi yoki o'zgaradigan modellar** (mavjudlari buzilmaydi: faqat yangi jadval yoki `null=True`/`blank=True` maydon)

| Model | Nima | Nega |
|---|---|---|
| `audit.AuditEntry` | kim, qachon, amal (create/update/delete/approve/reject/login...), obyekt turi va id, nomi, `changes` JSON `{maydon: [eski, yangi]}` | Topshiriq: "kim, qachon, nima, eski → yangi". Django `LogEntry` eski qiymatni saqlamaydi. IP saqlanadimi — A5 |
| `bot.Submission.before` | yuborilgan paytdagi eski qiymatlar (JSON, null) | Moderatsiyada eski ↔ yangi; eski yozuvlar uchun joriy qiymat ko'rsatiladi |
| `catalog.StorePhoto` | do'kon, fayl, tartib | Topshiriq: "rasmlar" (ko'plik); `Store.photo_url` saqlanadi |
| `catalog.Floor.plan` | yuklangan SVG fayl (null) | Hozir `svg_file` — `frontend/public/maps` dagi fayl nomi; yuklangan reja bo'lsa sayt shuni oladi |
| `promotions.Promotion.banner` | yuklangan rasm (null) | `banner_url` matn sifatida qoladi |
| `mallinfo.MallInfo.about`, `video_url` | biz haqimizda (uz/ru), video havolasi | Topshiriq 6-modul; video fayl yoki havola — OPEN_QUESTIONS #48 |
| `mallinfo.HomeBanner` | sarlavha uz/ru, rasm, havola, tartib, muddat, holat | Topshiriq 6-modul, TZ 3 "bosh sahifa: banner" |

**Fayl yuklash xavfsizligi**: rasm — Pillow bilan ochib qayta saqlash (tur va o'lcham cheklovi); SVG — XML'ni tashqi entity'siz o'qish (`defusedxml`) va ruxsat etilgan element/atribut ro'yxati bo'yicha qayta qurish (`script`, `foreignObject`, `on*`, tashqi `href` olib tashlanadi). Saqlash joyi — OPEN_QUESTIONS #46, `docs/RESEARCH.md` §10.

**Audit qanday yoziladi**: `/api/admin/` dagi har yozish amali bitta servis funksiyasi orqali (`audit.record(user, action, obj, before, after)`), ma'lumot o'zgarishi bilan bitta tranzaksiyada. Login, logout, 2FA o'zgarishi ham yoziladi. Jurnal faqat o'qiladi, o'chirilmaydi.

**Stage 12 natijasi (2026-12-18)** — rejadan farqlari va aniqlashtirishlar:

- Ilovalar: `adminapi` (view, serializer, ruxsat, fayl tozalash) va `audit` (`AuditEntry`, `services.record/snapshot/diff`). Ommaviy API o'zgarmadi.
- Tarjima maydonlari admin API'da haqiqiy ustunlar bilan: `name_uz`, `name_ru` (ommaviy API'dagi `{"uz", "ru"}` emas): forma ikkala tilni tahrirlaydi. Bo'sh tarjima bazada `null`.
- Qo'shimcha amallar o'z ruxsatini so'raydi (`action_permissions`): tasdiqlash/rad etish — `bot.change_submission`, ijarachini uzish — `bot.change_botuser`, rasm — `catalog.change_store`, reja — `catalog.change_floor`, zona ↔ do'kon — `catalog.change_zone` + `change_store`, banner — `promotions.change_promotion`. Bosh sahifa bannerlari — `mallinfo.*_mallinfo` (roles.py o'zgarmaydi). Audit — `admin.view_logentry` (A4).
- Zona ↔ do'kon: `POST zones/{id}/store {"store": id | null}` (rejadagi `PATCH zones/{id}` o'rniga: bog'lash ikki obyektni o'zgartiradi, alohida amal aniqroq).
- Ijarachi taklifi javobida `command: "/ijarachi KOD"` — bot bugun shuni qabul qiladi; t.me deep link — #49 ochiq.
- Dashboard davri: `day` — bugun, `week` — bugun va oldingi 6 kun, `month` — bugun va oldingi 29 kun (Toshkent vaqti).
- Fayl cheklovlari: rasm JPG/PNG/WebP, ≤ 5 MB, ≤ 25 mln piksel, Pillow bilan qayta saqlanadi (EXIF yo'q), nom tasodifiy; SVG ≤ 1 MB, DTD/entity rad etiladi, ruxsat ro'yxati: `uploads.py`. Javobda rejadagi zona shakllari va bazadagi zonalar farqi.
- Kirish: parol bosqichidan keyin faqat `me`, `logout`, `otp/*` ochiq; 2FA ulangan bo'lsa `otp/setup` 409 (o'g'irlangan parol ikkinchi ilova qo'sha olmaydi; qayta ulash — superadmin `reset-2fa`). Noto'g'ri kodlarga django-otp o'zi kechikish qo'yadi.
- Sessiya: `SESSION_COOKIE_AGE` 8 soat, har so'rovda uzayadi (A7) — Django `/admin/` ga ham tegishli.
- Rol yoki faollik o'zgarsa yoki 2FA qayta o'rnatilsa — foydalanuvchining hamma sessiyalari o'chiriladi. Superadmin o'z rolini o'zgartira yoki o'zini o'chira olmaydi.
- CSV: UTF-8 BOM (Excel uchun), formula bilan boshlanadigan katak `'` bilan.
- Django `/admin/` bu bosqichda o'zgarmadi (dasturchi: har rolning kirishi yangi joyi tayyor bo'lgach yopiladi) — Stage 13 va Mini App bosqichi.

**O'sish bilan qayta ko'riladi**: hodisalar jadvali juda o'ssa — kunlik yig'ma jadval; xodimlar ko'paysa — rollar UI orqali emas, kodda qoladi (`accounts/roles.py`).

## 4. Asosiy oqimlar
**Xaridor do'kon qidiradi va xaritada ko'radi**
1. Brauzer `/uz/stores` ni so'raydi. Next.js keshdagi tayyor sahifani beradi (kesh bo'lmasa API dan oladi).
2. Do'konlar ro'yxati sahifa bilan birga yuboriladi (demo: ~24 do'kon). Qidiruv va filtr brauzerda, tarmoqsiz ishlaydi: matn kichik harfga o'tkaziladi, belgilar normallashtiriladi (o', g' variantlari). So'rov so'zi matndagi so'zning boshiga mos kelishi kerak, to'liq mos so'zlar oldin chiqadi (2026-12-26 qarori). Bot xuddi shu qoidalarni `backend/bot/search.py` da takrorlaydi.
3. Do'kon bosilsa `/uz/stores/<slug>` ochiladi; "Xaritada ko'rish" `/uz/map?store=<slug>` ga olib boradi.
4. Xarita sahifasi do'konning zonasini va qavatini topadi, shu qavat SVG sini ochadi, zonani ajratadi va qizil belgi qo'yadi.

**Admin kontentni o'zgartiradi**
1. Admin `/admin` ga login va parol bilan kiradi (Railway dagi Django).
2. Do'kon yoki aksiyani saqlaydi. Django `post_save` signali Next.js ning `/api/revalidate` manziliga maxfiy sarlavha bilan so'rov yuboradi (tegishli kesh yorlig'i bo'yicha).
3. Next.js keshdagi sahifalarni yangilaydi. Agar so'rov muvaffaqiyatsiz bo'lsa, saqlash to'xtatilmaydi: xato jurnalga yoziladi va sahifa belgilangan muddatdan (masalan 60 soniya) keyin o'zi yangilanadi.

**Aksiya muddati tugaydi**
API faqat faol aksiyalarni qaytaradi; aksiyalar va bosh sahifa qisqa muddatli kesh bilan (taxminan 60 soniya) ishlaydi, shuning uchun muddati o'tgan aksiya eng ko'pi bilan shu vaqt ko'rinib qolishi mumkin. Buni qabul qilamiz va PRD M3 ga muvofiq testda tekshiramiz.

## 5. Xavfsizlik
| Mavzu | Qaror |
|---|---|
| Maxfiy kalitlar | Faqat `.env` (gitignore) va Vercel/Railway muhit o'zgaruvchilarida. `.env.example` da bo'sh qiymatlar. `NEXT_PUBLIC_` prefiksli o'zgaruvchiga maxfiy narsa yozilmaydi |
| Backend manzili | Server tomonidagi o'zgaruvchi (`API_URL`); brauzerga chiqmaydi |
| CORS | Xaridor tomonda backend ga to'g'ridan-to'g'ri so'rov yo'q, shuning uchun CORS yopiq; `django-cors-headers` kerak bo'lsa faqat aniq manzillar bilan |
| Ommaviy API | Faqat o'qish (GET), autentifikatsiyasiz; DRF throttling bilan cheklanadi |
| Admin kirish | Login va parol; kirish urinishlariga cheklov (django-axes yoki shunga o'xshash, TEKSHIRILADI); kuchli parol; 2FA keyin (django-otp, TEKSHIRILADI) |
| Revalidate | Maxfiy sarlavha bilan; kalit noto'g'ri bo'lsa 401 |
| Kiritilgan ma'lumot | Django ORM (SQL qo'shishdan himoya), DRF serializer tekshiruvi; React matnni o'zi escape qiladi, `dangerouslySetInnerHTML` ishlatilmaydi |
| HTTPS | Vercel va Railway ikkalasi HTTPS beradi (TEKSHIRILADI Faza 5) |
| Rasmlar | Railway disk i saqlanmaydigan bo'lishi mumkin (TEKSHIRILADI): MVP da rasmlar `photo_url` (frontend `public/` dagi demo rasmlar yoki tashqi manzil); admin orqali yuklash keyingi bosqich (OPEN_QUESTIONS #23) |
| Shaxsiy ma'lumot | Xaridordan hech narsa yig'ilmaydi; ko'rsatiladigan telefon/Telegram do'konning ish aloqasi |

## 6. Papkalar tuzilmasi (monorepo)
```
mall-portall/
  backend/                  Django loyihasi (Railway root: backend/)
    config/                 settings, urls
    catalog/                Floor, Zone, Category, Store
    promotions/             Promotion
    mallinfo/               MallInfo
    tests/
    manage.py, requirements.txt
  frontend/                 Next.js (Vercel root: frontend/)
    app/[locale]/           sahifalar: /, stores, stores/[slug], map, promotions, about
    app/api/revalidate/     kesh yangilash (maxfiy sarlavha)
    components/             StoreCard, MapView, FloorSwitcher, ...
    lib/api.ts              backend bilan serverdan muloqot
    public/maps/            A-1.svg … D-3.svg (generated from lib/demo3d/data.ts)
    public/demo/            demo rasmlar
    messages/               uz.json, ru.json (interfeys matnlari)
  docs/  ai-log/  scripts/  guide/
```

## 7. Ma'lum cheklovlar va xavflar
- Ikki alohida deploy (Vercel, Railway) birinchi stage da ishga tushiriladi, oxirgi kunga qoldirilmaydi (PRD R1).
- Next.js server render va ISR ning Vercel Hobby limitlari TEKSHIRILADI (OPEN_QUESTIONS #19).
- Railway bepul reja noaniq (OPEN_QUESTIONS #20): `/health` orqali ishlashini tekshirib turamiz.
- SVG xarita qo'lda tayyorlanadi: zona shaklini o'zgartirish dasturchi ishi; do'kon↔zona bog'lanishi admin da.

## 8. Dizayn tokenlari (ko'k va sariq, 2026-12-28)
Avvalgi "premium issiq" yo'nalish almashtirildi (docs/decisions.md 2026-12-28). Qiymatlar bitta joyda: `frontend/app/tokens.css`.

| Token | Qiymat | Vazifa |
|---|---|---|
| `--bg` | #F5F7FB | sahifa foni |
| `--card` | #FFFFFF | karta, header |
| `--map-fill` | #DBE3F1 | xaritadagi do'konlar |
| `--line` | #D0D9E8 | ingichka chiziqlar |
| `--text` | #081230 | asosiy matn |
| `--text-2` | #46526E | ikkinchi darajali matn |
| `--accent` | #12307A | ko'k: havola, tanlangan filtr, fokus; admin panelda tugma ham |
| `--color-highlight` | #FFC420 | sariq: bezak, saytdagi asosiy tugma (ustida to'q ko'k matn) va xaritada tanlangan do'kon. **Yorug' fonda matn uchun ishlatilmaydi** (oqda 1.6) |
| `--marker` | #C62B1E | xaritadagi qizil **pin** |

Kontrast (WCAG, hisoblangan 2026-12-28): asosiy matn/fon 17.2, ikkinchi matn/fon 7.3, ko'k/fon 11.3, oq matn ko'k tugmada 12.1, ko'k matn sariq tugmada 11.6, pin/tanlangan do'kon 3.5, pin/oddiy do'kon 4.3 (matn emas, 3 dan yuqori).

### 8.1 Dizayn tizimi (2026-12-16): tokenlar va qo'llanma
Hamma qiymatlar `frontend/app/tokens.css` da, 4 qatlam: **primitiv** (palitra) → **semantik** (`--color-text`, `--color-accent`: rang nima UCHUN) → **komponent** (`--button-height`, `--card-padding`) → **eski nomlar** (`--bg`, `--card`, ...; `globals.css` hali shularni ishlatadi, qiymatlar o'zgarmagan). Qoida: komponent CSS ida hex yozilmaydi, faqat semantik yoki komponent token.

**Ranglar** (kontrast fonga nisbatan; hammasi oddiy matn uchun ≥ 4.5)
| Vazifa | Token | Yorug' | Qorong'i |
|---|---|---|---|
| Fon / karta / input | `--color-bg` / `--color-surface` / `--color-surface-raised` | #F5F7FB / #FFF / #FFF | #070D1F / #0E1733 / #152042 |
| Asosiy matn / ikkinchi matn | `--color-text` / `--color-text-muted` | 17.2 / 7.3 | 17.2 / 10.6 |
| Asosiy (yorug'da ko'k, qorong'ida sariq): havola, asosiy tugma, fokus | `--color-accent` | #12307A, 11.3 | #FFC420, 12.1 |
| Ikkilamchi (havorang-ko'k): teg, ikkilamchi tugma, tadbir sanasi | `--color-secondary` | #2C55A8, 6.6 | #94B4F5, 9.3 |
| Holat: muvaffaqiyat / ogohlantirish / xavf / ma'lumot | `--color-success` ... `--color-info` (+ `-bg`) | 5.4 / 4.9 / 5.2 / 5.6 (o'z foniga) | 7.2 / 8.0 / 6.3 / 7.4 |
| Control chegarasi (input) | `--color-border-strong` | #6F7D9B, oqda 4.1 (≥ 3, WCAG 1.4.11) | #6D7FAE |
| Xarita pini | `--color-marker` | #C62B1E | #FF6A55 |

Do'kon holati: "Ochiq" = success, "Hozir yopiq" = warning, "Vaqtincha yopiq" = danger. **Rang yolg'iz ishlatilmaydi**: doim matn va belgi bilan (WCAG 1.4.1).
**Qorong'i rejim** tokenlari tayyor, lekin faqat `<html data-theme="dark">` bilan yoqiladi. `globals.css` dagi qattiq `#fff` lar tokenlarga ko'chirilgach `prefers-color-scheme` ga ulanadi (izoh `tokens.css` da).

**Shrift:** saytda sarlavha `--font-heading` (Montserrat Bold, `public/fonts/`, lotin 19 KB + kirill 11 KB, faqat kerakli fayl yuklanadi), matn `--font-sans` (tizim shrifti). Admin panel sarlavhasi `--font-serif` (Georgia), web-shrift yuklanmaydi. O'lchamlar: 13 / 14 / **16** / 18 / 20 / 24 / 28–36 (h1, `clamp`) / 32–48 (hero). Input doim 16px (iOS zoom qilmasin). Qator balandligi: sarlavha 1.2, matn 1.55.
**Oraliq:** 4px to'r: 4, 8, 12, **16** (telefonda chet), 20, 24, 32, 40, 48, 64. Kartalar orasi 16, bo'limlar orasi 32–48.
**Radius:** 8 (til tugmasi), 10 (tugma, input), 14 (karta), 20 (hero), 999 (badge, chip).
**Soya:** kartalar tekis (chegara bilan); `--shadow-md` hover va yopishqoq header, `--shadow-lg` popover, xaritadagi karta, telefondagi sidebar. Fokus: `--ring` (3px ko'k).
**Bosiladigan har narsa** kamida 44px balandlikda (`--tap-target`).

### 8.2 Komponentlar
| Komponent | Tuzilishi | Holatlar va qoidalar | Hozirgi klass |
|---|---|---|---|
| **Tugma** | Asosiy: saytda sariq fon + `--color-on-highlight` (`.button`), admin panelda accent fon + `--color-on-accent`. Ikkilamchi: secondary fon. Chegarali (outline): surface + `--color-border-strong`. Matnli (link-button) | Balandlik 44, padding 0 20, radius 10, shrift 16/600. Hover: `--color-accent-hover`; fokus: `--ring`; disabled: 50% shaffof, `cursor: not-allowed`. Bir ekranda bitta asosiy tugma | `.button`, `.link-button` |
| **Input / select** | Yorliq tepada (14/600, muted), maydon, xato matni pastda (danger + belgi) | Balandlik 44, fon `--color-surface-raised`, chegara `--color-border-strong`, radius 10, matn 16. Fokus: chegara accent + `--ring`. Placeholder yorliq o'rnini bosmaydi | `.field` |
| **Do'kon kartasi** | Chapda 64px rasm yoki bosh harf; nom (18, sarlavha shrifti), tovar turlari (muted), meta: qavat · kategoriya (accent 14); pastda "📍 Xaritada" | Karta butunligicha havola; hover: chegara accent. Bo'sh maydon ko'rsatilmaydi. Holat bo'lsa: badge (pill, `-bg` fon + matn + belgi) | `.store-card`, `.store-item` |
| **Aksiya kartasi** (2026-12-29: rangli fon, oq matn, uch rang navbat bilan; bosh sahifa, aksiyalar va do'kon sahifasida bir xil) | Banner 16:9 (lazy), sarlavha, shart (2 qator), muddat badge ("… gacha"), do'kon havolasi | Faqat faol aksiya; 3 kundan kam qolsa muddat badge warning. Bannersiz ham chiroyli (sunken fon + sarlavha) | `.promo-card` |
| **Tadbir kartasi** (keyingi bosqich, TZ: "tadbirlar taqvimi") | Chapda 56px sana bloki (kun katta, oy kichik; secondary), o'ngda nom, vaqt, joy (qavat), "Xaritada" | O'tgan tadbir ko'rinmaydi (aksiya qoidasi kabi). Sana `<time datetime>` bilan | — (hali yo'q) |
| **Sidebar** | Kompyuterda 280px chap panel (xarita: qavatlar va do'konlar ro'yxati; katalog: filtrlar). Telefonda pastdan chiquvchi panel yoki filtr bloki | Surface fon, chegara o'ngda; telefonda `--shadow-lg`, `--z-overlay`, Esc va "Yopish" tugmasi, fokus ichida qoladi | `.map-layout` (qisman) |
| **Header** | Chapda logotip (sumka + "A") va nom, o'rtada menyu, o'ngda UZ/RU | Balandlik 72, `--header-bg` (to'q ko'k) fon; joriy sahifa `aria-current` + sariq chiziq. 900 px dan kichik ekranda menyu tugma bilan ochiladi (Esc, tashqariga bosish va sahifaga o'tish yopadi) | `.site-header`, `.main-nav`, `.menu-button`, `.lang-switch` |
| **Bosh sahifa** | Hero (bino rasmi, qidiruv, ish vaqti/qo'ng'iroq/manzil) → kategoriya paneli → bannerlar (bo'lsa) → do'konlar va aksiyalar yonma-yon → xizmatlar | Do'konlarni `lib/homeStores.ts` har kategoriyadan navbat bilan oladi; rasmlar `lib/homeImages.ts`, `docs/IMAGES.md` |
| **Footer** | Logotip, telefon, manzil, ish vaqti (paneldan), Telegram bot | Bo'sh maydon ko'rsatilmaydi; backend javob bermasa brend va bot qoladi | `components/SiteFooter.tsx` |

### 8.3 Admin dizayn tizimi (`admin/`, Stage 11, 2026-12-18)

Namuna sahifasi: http://localhost:3001/uz/design-system (DEMO ma'lumot `seed_demo` dan, sahifada belgilangan).

| Qatlam | Fayl | Qoida |
|---|---|---|
| Brend | `admin/app/brand-tokens.css` | `frontend/app/tokens.css` ning aynan nusxasi; `admin/lib/tokens.test.ts` farq bo'lsa yiqiladi |
| Admin | `admin/app/admin.css` (`:root` boshi) | Zichlik: boshqaruv 36 px sichqoncha bilan, 44 px sensorli ekranda (`pointer: coarse`), matn 15 px; yangi ranglar faqat `color-mix()` bilan brend tokenlaridan (yangi hex yo'q) |
| Mavzu | `lib/theme.ts` | Yorug' / qorong'i / tizim bo'yicha; tanlov `localStorage` da (sir emas), birinchi chizishdan oldin `<head>` skripti |
| Holat | `lib/status.ts` | Har holatning rangi bitta joyda: kutilmoqda — warning, rad etilgan — danger, tasdiqsiz kuchga kirgan — info, aksiya holati sanadan (`promotions.active()` bilan bir xil) |

| Komponent | Fayl | Holatlar va a11y |
|---|---|---|
| Button | `components/ui/Button.tsx` | primary, secondary, ghost, danger; sm; loading (spinner, ikkinchi bosish bloklanadi), disabled |
| Badge | `ui/Badge.tsx` | 6 ton; nuqta + so'z (faqat rang emas, WCAG 1.4.1) |
| TextField, SelectField, TextArea, Checkbox | `ui/Field.tsx` | label `for`, majburiy belgisi, hint va xato `aria-describedby`, `aria-invalid`, xato `role="alert"` |
| FilterBar | `ui/FilterBar.tsx` | `<form role="search">`, Enter qidiradi, "Filtrni tozalash" faqat filtr bo'lsa |
| DataTable | `ui/DataTable.tsx` | `<caption>`, `th scope="col"`, `aria-sort`, yuklanishda skeleton qatorlar, bo'sh holat, ≤640 px da qator kartaga aylanadi (`data-label`) |
| Pagination | `ui/Pagination.tsx` | `nav` + `aria-current="page"`, "1–20 / 134" `aria-live` |
| Modal | `ui/Modal.tsx` | native `<dialog>`: fokus ichida, Esc yopadi, fokus ochgan tugmaga qaytadi; tasdiqlashda fokus "Bekor qilish" da |
| Toast | `ui/Toast.tsx` | muvaffaqiyat `role="status"` 5 s; xato `role="alert"`, o'zi yopilmaydi; ekranda ko'pi bilan 3 ta |
| EmptyState, Loading, Skeleton | `ui/EmptyState.tsx`, `ui/Loading.tsx` | nima bo'ldi + nima qilish; `role="status"`; harakat kamaytirilsa animatsiya yo'q |

Kontrast: `lib/tokens.test.ts` ikkala mavzuda 15 juft matn/fon (≥ 4.5:1) va input chegarasini (≥ 3:1) CSS qiymatlaridan hisoblaydi.

