# Rivojlanish bosqichlari (Stages)

> Versiya 0.1 · 2026-12-15 · Faza 3. Har bosqich 1–3 kunlik ish. Har bosqich oxirida: VERSION + CHANGELOG + `docs_check.py` + git tag.
> **Vaqt asosi (ASSUMPTION):** kuniga ~4 soat (dasturchi, 2026-12-15), topshirish sanasi hali aytilmagan (OPEN_QUESTIONS #22), taxminan 12 ish kuni ≈ 48 soat. Sana aytilganda reja qayta hisoblanadi.
> **Kesim chizig'i:** vaqt yetmasa PRD 12-bo'limdagi tartib bo'yicha pastdan tashlanadi: avval F13, F15, F14, F12. F10 (ikki til) tashlanmaydi: bu mijoz talabi (PRD qarori).
> Har bosqichdagi kod uchun test yoziladi; "Tayyor" mezoni test va ishlayotgan joyni (lokal yoki deploy) ko'rsatishni o'z ichiga oladi.

| Stage | Nomi | Versiya | Kun | Soat |
|---|---|---|---|---|
| 1 | Poydevor: backend, baza, demo ma'lumot, birinchi deploy | 0.1.0 | 2 | ~8 |
| 2 | Next.js, ikki til, do'konlar katalogi | 0.2.0 | 3 | ~12 |
| 3 | Interaktiv xarita (3 qavat) | 0.3.0 | 3 | ~12 |
| 4 | Aksiyalar, bosh sahifa, markaz haqida | 0.4.0 | 2 | ~8 |
| 5 | Sifat, xavfsizlik, reliz | 1.0.0 | 2 | ~8 |

## Stage 1 — Poydevor: backend, baza, demo ma'lumot, birinchi deploy · 0.1.0
**Maqsad:** ma'lumotlar bazasi, admin panel va ommaviy API ishlaydi hamda Railway va Neon da jonli turadi. Eng xavfli qism (deploy) birinchi kundan tekshiriladi.
**Vazifalar:**
- [x] Docker: backend va frontend Dockerfile (dev/prod), lokal docker-compose (dasturchi talabi, 2026-12-15)
- [x] Monorepo papkalari (`backend/`, `frontend/`), `.env.example`, `.gitignore` tekshiruvi
- [x] Django loyihasi va ilovalar: `catalog`, `promotions`, `mallinfo`
- [x] Modellar: Floor, Zone, Category, Store, Promotion, MallInfo; ikki tilli maydonlar (modeltranslation)
- [x] Django admin: do'kon, kategoriya, qavat/zona, aksiya, markaz ma'lumoti; Store va Promotion uchun `is_published`
- [x] Demo ma'lumot buyrug'i: 3 qavat, ~24 o'ylab topilgan do'kon (uz + ru), kategoriyalar, 3–5 aksiya (faol, boshlanmagan, muddati o'tgan), 1 bo'sh zona
- [x] DRF GET endpointlar: `/api/stores`, `/api/stores/<slug>`, `/api/floors`, `/api/promotions` (faqat faol), `/api/mall`; `/health` (versiya bilan)
- [x] API hujjati: drf-spectacular, Swagger UI `/api/docs/` (dasturchi talabi, 2026-12-15)
- [x] Testlar: nashr qilinmagan do'kon ko'rinmaydi; muddati o'tgan aksiya ko'rinmaydi; zona kodi noyob
- [ ] Neon bazasiga ulanish; Railway ga deploy; migratsiyalar
**Tayyor deb hisoblanadi (Definition of Done):**
- [ ] Railway dagi `/health` 200 va versiyani qaytaradi; `/api/stores` demo ma'lumot beradi
- [ ] Admin ga login qilib do'konni o'zgartirsa bo'ladi va o'zgarish `LogEntry` da ko'rinadi
- [ ] testlar o'tadi (`pytest` yoki `manage.py test`)
- [ ] VERSION = 0.1.0, CHANGELOG yozildi, `git tag -a v0.1.0`

## Stage 2 — Next.js, ikki til, do'konlar katalogi · 0.2.0
**Maqsad:** xaridor `/uz` va `/ru` da do'konlarni qidirib, kartochkasini ko'ra oladi; sahifalar Vercel da jonli.
**Eslatma (2026-12-15):** dasturchi talabi bilan avval lokal qism (docker compose), keyin deploy va revalidate. `decisions.md` ga qarang.
**Vazifalar:**
- [x] Dizayn yo'nalishi tanlangan (A/B/C), ranglar va shriftlar tokenlari
- [x] Next.js (TypeScript, App Router); umumiy maket: sarlavha, tillar almashtirgich, pastki qism
- [x] `/uz` va `/ru` marshrutlash; interfeys matnlari `messages/uz.json`, `messages/ru.json` (tarjima kutubxonasini tanlash va `decisions.md` ga yozish)
- [x] `lib/api.ts`: backend dan serverda olish (`API_URL`), xato holati
- [x] Do'konlar ro'yxati: qidiruv (normallashtirilgan), kategoriya va qavat filtri; natija bo'lmasa tushunarli xabar
- [x] Do'kon kartochkasi: qavat, tavsif, tovar turlari, ish vaqti, telefon (`tel:`), Telegram havolasi; bo'sh maydon ko'rinmaydi
- [x] ISR va `/api/revalidate` + Django `post_save`/`post_delete` signali (maxfiy sarlavha bilan; lokal sinaldi 2026-12-16)
- [ ] Vercel ga deploy; Vercel ↔ Railway ulanishi
**Tayyor deb hisoblanadi:**
- [ ] Jonli saytda ikki tilda do'kon topiladi va kartochka ochiladi
- [ ] Adminda o'zgartirilgan do'kon nomi saytda yangilanadi (revalidate ishlaydi), yoki kechikish hujjatda (lokal prod buildda 1 soniyada yangilandi; jonli saytda tekshirish qoldi)
- [x] 360 px da gorizontal skroll yo'q (lokal tekshirildi 2026-12-15)
- [x] testlar: qidiruv normallashtirish, kategoriya filtri, revalidate kalitsiz 401
- [ ] VERSION = 0.2.0, CHANGELOG, tag `v0.2.0`

## Stage 3 — Interaktiv xarita (3 qavat) · 0.3.0
**Maqsad:** do'konni tanlasa, to'g'ri qavat ochilib, zona ajratiladi va qizil belgi turadi; qavatdan qavatga o'tish ko'rsatiladi (dasturchi talabi: 3 qavat).
**Eslatma (2026-12-15):** svg-pan-zoom o'rniga o'z kodimiz (`lib/mapView.ts`): ikki barmoqli chimchilash uchun kutubxona Hammer.js ni ham talab qiladi. Demo da 21 do'kon (24 zona, 3 tasi bo'sh). Lokal tekshirildi; reliz deploy bilan.
**Vazifalar:**
- [x] 3 ta SVG reja (`floor-1..3.svg`, har birida ~8 zona, har zonaning `id` si seed dagi kod bilan bir xil)
- [x] Inline SVG komponenti, zona ↔ do'kon bog'lanishi (API dagi `zone.code`)
- [x] Qavat almashtirgich; tanlangan do'konning qavati avtomatik ochiladi
- [x] Zonani ajratish va qizil pin (mijoz "qizil nuqta" degan; dasturchi qarori: pin, uchi zona ichida)
- [x] svg-pan-zoom: sensor, chimchilab kattalashtirish, tugmalar — kutubxona o'rniga o'z kodimiz (`lib/mapView.ts`, `FloorMap.tsx`: sudrash, ikki barmoq, tugmalar; 2026-12-20 kodda tekshirildi); haqiqiy telefonda chimchilash deploydan keyin
- [x] Do'kon kartochkasidan va ro'yxatdan "Xaritada ko'rish"; xaritadagi zona bosilsa do'kon kartochkasi
- [x] Rangga tayanmaslik: tanlangan do'kon nomi va qavati matn sifatida ham chiqadi; klaviatura bilan zonani tanlash
- [x] Testlar: har bir demo do'kon aynan bitta zonaga; zonasiz do'kon xatosiz ishlaydi; noto'g'ri do'kon ajratilmaydi (PRD M2)
**Tayyor deb hisoblanadi:**
- [x] 24 ta do'konning har biri xaritada to'g'ri qavat va zonada ko'rinadi (avtomatik test + qo'lda tekshiruv)
- [x] Telefonda (360 px) bosish, kattalashtirish va qavat almashtirish ishlaydi
- [ ] VERSION = 0.3.0, CHANGELOG, tag `v0.3.0`

## Stage 4 — Aksiyalar, bosh sahifa, markaz haqida · 0.4.0
**Maqsad:** xaridor bosh sahifadan ish vaqti, manzil, aksiyalarga 2–3 bosishda yetadi.
**Eslatma (2026-12-15):** alohida aksiya sahifasi qilinmadi: ro'yxatdagi kartada sarlavha, shart, muddat va do'kon to'liq ko'rinadi. Banner rasmi o'rnida bezak (haqiqiy foto/video mijozdan, OPEN_QUESTIONS #26). Bosish soni: bosh sahifadan do'kon/aksiya/manzil 0–2 bosish (qo'lda tekshirildi).
**Vazifalar:**
- [x] Aksiyalar ro'yxati va aksiya sahifasi (muddat, shart, do'kon havolasi, banner)
- [x] Do'kon kartochkasida shu do'konning faol aksiyalari
- [x] Bosh sahifa: banner, qidiruv, kategoriyalar, joriy aksiyalar, ish vaqti, manzil, aloqa
- [x] "Biz haqimizda / aloqa" sahifasi (MallInfo)
- [x] Testlar: boshlanmagan va muddati o'tgan aksiya hech qayerda ko'rinmaydi (PRD M3)
**Tayyor deb hisoblanadi:**
- [x] Bosh sahifadan do'kon, aksiya, manzil va ish vaqtiga ≤ 3 bosishda yetiladi (PRD M1 uchun qo'lda tekshiruv)
- [ ] VERSION = 0.4.0, CHANGELOG, tag `v0.4.0`

## Stage 5 — Sifat, xavfsizlik, reliz · 1.0.0
**Maqsad:** demo mijozga ko'rsatishga tayyor: tez, xavfsiz, hujjatlashtirilgan.
**Vazifalar:**
- [ ] Dizaynni silliqlash (premium, minimalistik) va tezlik: rasmlar, shriftlar
- [x] SEO: meta-teglar, `sitemap.xml`, har do'kon uchun URL (F14) — `app/sitemap.ts`, `robots.ts`, har sahifada `generateMetadata`, JSON-LD (2026-12-20 tekshirildi)
- [x] Accessibility tekshiruvi (klaviatura, kontrast, alt-matn): WCAG 2.1 AA, 7 sahifa 360 px da, topilganlar tuzatildi (2026-12-16); ekran o'qigich (NVDA/TalkBack) bilan qo'lda sinov qoldi; accessibility tree va klaviatura 5 sahifada tekshirildi (2026-12-19)
- [x] Mobil Lighthouse Performance ≥ 80 (PRD M4), natijani yozish: production build lokal, 6 sahifa mediana 85–90 (2026-12-19, PRD "Mezonlarni o'lchash"); jonli URL da qayta o'lchash qoldi
- [x] Admin login urinishlariga cheklov (IP ga 15 daqiqada 10) va API throttling (120/min), testlar bilan (2026-12-16)
- [x] Xavfsizlik: CORS va muhit o'zgaruvchilari tekshiruvi, maxfiy kalit `NEXT_PUBLIC_` da emasligi — CORS yo'q (brauzer Django ga bormaydi), `NEXT_PUBLIC_` da maxfiy narsa yo'q, git tarixida kalit yo'q (2026-12-19); HSTS, HTTPS yo'naltirish, xavfsizlik sarlavhalari (1.9.0)
- [x] Mustaqil ko'rib chiqish: auth va ommaviy endpointlar diff ini yangi sessiya yoki boshqa vosita bilan tekshirib, natijani yozish (AGENTS.md) — 2026-12-19, alohida agent: 1 HIGH (DRF Basic auth, tasdiqlandi), 2 MEDIUM, 5 LOW; ro'yxat TODOS da
- [ ] `docs/DEPLOY.md` (qayta deploy va **rollback**), README skrinshotlari (demo ma'lumot)
- [x] 2FA ni qo'shish MVP dan keyin (qaror: login/parol hozircha) — TOTP + tiklash kodlari panelda va `/admin/` da (1.6.0–1.7.0)
**Tayyor deb hisoblanadi:**
- [ ] Jonli URL README da; `/health` ishlaydi; testlar o'tadi
- [ ] PRD M1–M5 mezonlari tekshirilgan va natija yozilgan (M4 lokal o'lchandi; M1 protokoli PRD da, 3–5 kishi bilan sinov qoldi)
- [ ] VERSION = 1.0.0, CHANGELOG, tag `v1.0.0`

## Qo'shimcha — 3D do'kon tanlash demosi (dasturchi talabi, 2026-12-16)
Maqsad: sintetik 4 bino × 3 qavat majmuada majmua → bino → qavat → do'kon tanlash, 3D va ro'yxat (fallback) rejimida aloqa tugmasigacha. Buyurtmachi TZ sida yo'q: konsept sifatida ko'rsatiladi.
- [x] Sintetik ma'lumot (60 do'kon, noyob id va nom), ish holati (Toshkent vaqti), navigatsiya, kamera va ko'rinish qoidalari + 21 test
- [x] `/uz/3d`, `/ru/3d`: breadcrumb, Orqaga, Reset, Oldingi, Keyingi (sticky), URL holati `?b=&f=&s=`
- [x] 3D sahna (R3F): silliq kamera, cutaway (shisha qobiq, yuqori qavatlar yashirin), faqat tanlangan do'kon urg'u rangida, "Demo" va "Konseptual vizualizatsiya" yozuvi
- [x] Fallback: WebGL yo'q, `PerformanceMonitor` sekin deb topsa, 3D xatosi yoki foydalanuvchi tanlasa: ro'yxat va rasmli kartochkalar
- [x] F4 detail: nom, kategoriya, qavat, maydon, ish vaqti, holat (rang + matn + belgi), foto, 2D planirovka, interyer, telefon va Telegram; ijara narxi yo'q
- [x] Tashqi ko'rinish dasturchi bergan rasm asosida: 4 blok bitta qatorda, vitrina, peshtaxtada demo do'kon nomi, o'rtada yog'och kirish, tomda bloklar, parkovka, mashina, daraxtlar (faqat majmua darajasida)
- [x] Kamera tanlangan qutini to'liq kadrga sig'diradi; telefonda majmua yon tomondan ko'rsatiladi
- [x] Boyitish (dasturchi talabi, crmdev.uz darajasi ilhom sifatida, hech narsa olinmagan): osmon shaderi va quyosh soyasi, kod bilan yasalgan teksturalar, favvora, fonarlar, gulzorlar, skameykalar, qatlamli daraxtlar, yuruvchi odamlar va mashinalar, kun/tun tugmasi, kompas, to'liq ekran
- [x] Qavat ochilganda do'kon ichi: kategoriya bo'yicha javon, peshtaxta, stol, kiyim ilgichi; koridor skameykasi; eshik oldida holat chizig'i, yorliqda belgi, izoh (legend) + 16 test
- [x] Avtomatik sifat: high / medium / low, sekinlikda pog'onama-pog'ona pasayadi, keyin ro'yxat; `PerformanceMonitor` fallback xatosi tuzatildi (tez qurilmada 12 s dan keyin ro'yxatga o'tib ketardi)
- [x] Dasturchi tekshiruvidan keyin: bino ochilganda tosh kub qolib ketish xatosi tuzatildi; qavat xarita kabi (har do'konda nom + kategoriya + holat), yozuvlar bosiladi; tugmalar haqiqiy bosish bilan sinaldi
- [x] crmdev.uz tartibi bo'yicha navigatsiya: bino darajasida haqiqiy bino (shisha quti emas), devor bosilsa shu qavat ochiladi, qavat yolg'iz ko'rsatiladi, sahna ichida qavat tanlagich (3/2/1/butun bino) + 5 test
- [ ] Lighthouse mobil (deploydan keyin), haqiqiy Telegram Mini App ichida sinash; boyitilgan sahnani haqiqiy telefonda fps bilan o'lchash
**Tayyor:** 360 px da 3D rejimda (A-3-04, yangi binoda B-3-04) va ro'yxat rejimida (C-2-02) do'kon topilib, aloqa tugmasi bosildi; gorizontal skroll yo'q; 45 frontend test o'tadi.

## Stage 6 — Telegram bot (TZ 3, 4, 5, 7-bo'limlar; dasturchi talabi 2026-12-17) · 1.1.0
**Maqsad:** sayt bilan bir bazadagi bot: xaridor do'kon va aksiyani topadi, saytdagi xaritaga o'tadi; ijarachi o'z mahsuloti va aksiyasini yuboradi, admin tasdiqlagach chiqadi. Token oxirida dasturchi tomonidan `.env` ga qo'yiladi.
- [x] Menyu (TZ 4): Do'kon topish, Qavatlar xaritasi, Aksiyalar, Biz haqimizda, Manzil/ish vaqti, Bog'lanish, Til
- [x] Qidiruv: nom, tovar, kategoriya; lotin va kirill o'zbekcha, ruscha, xatoga chidamli (sayt qidiruvining Python nusxasi, bir xil testlar)
- [x] Do'kon kartasi: nom, kategoriya, bino va qavat, tovar turlari, ish vaqti, telefon, Telegram, rasm; "Xaritada ko'rish" va "Saytda ochish" tugmalari (TZ 8: botdan saytga o'tish testi)
- [x] Aksiyalar: faqat faol (API bilan bir xil qoida), qaysi do'konniki
- [x] Til: uz/ru, tanlov saqlanadi (faqat Telegram id va til, TZ 7)
- [x] Ijarachi rejimi (TZ 4, 5): admin bergan bir martalik kod bilan do'konga bog'lanish; yangi mahsulot va aksiya, aksiyani tahrirlash → admin tasdig'i; narx va mavjudlik tasdiqsiz (PRD U9); faqat o'z do'koni; tarix saqlanadi
- [x] Webhook (secret_token tekshiruvi, rate limit) + lokal `run_bot_polling` + `set_bot_webhook`
- [x] Testlar tokensiz (28 test); README va DEPLOY da ishga tushirish
- [ ] Real token bilan Telegramda sinov (dasturchi tokenni qo'ygach)
**Tayyor:** barcha testlar o'tadi; token qo'yilgach dasturchi real Telegramda menyuning 7 bandini va ijarachi oqimini sinab ko'radi.

## Stage 7 — Telegram Mini App (TZ 4, 6; dasturchi talabi 2026-12-17, doira: xaridor qismi) · 1.2.0
**Maqsad:** sayt xaritasi, do'konlar va aksiyalar Telegram ichida ilova kabi ochiladi; Telegram ma'lumoti serverda tekshiriladi.
- [x] Botdagi "Xaritada ko'rish" va bino tugmalari `web_app` (Mini App) bo'lib ochiladi; xabar maydoni chapidagi menyu tugmasi "📱 Mini App" (dasturchi skrinshoti A2; HTTPS SITE_URL bo'lsa; lokalda Cloudflare tunnel)
- [x] SDK faqat Telegram ichida yuklanadi; ready, expand, Orqaga tugmasi, sarlavha va fon sayt ranglarida, t.me havolalari Telegram ichida
- [x] initData imzosi Django da tekshiriladi (HMAC, 24 soat), til botdagi tanlovdan; soxta ma'lumot 403
- [x] Testlar: backend 9 ta (imzo, eskirish, soxta, view, menyu tugmasi), frontend 9 ta; brauzerda haqiqiy token bilan imzolangan ma'lumot: /uz/map → /ru/map, pin saqlandi
- [ ] Haqiqiy Telegram ilovasida (Android, iOS, Desktop) sinash — Telegram Desktop va Android: bot (/start, til, menyu, Aksiyalar) va Mini App (bosh sahifa, UZ/RU, bo'limlar) ishlaydi, dasturchi skrinshotlari 2026-12-22 (@mall_portal_bot); iOS hali sinalmagan

## Stage 8 — Rollar va ijarachi kabineti (TZ 5; dasturchi jadvali 2026-12-18) · 1.3.0
**Maqsad:** admin panelda har rol faqat o'z qismini ko'radi; ijarachi o'z do'konini saytdagi admin kabinetida va botda boshqaradi, o'zgarishlar tasdiqdan keyin chiqadi.
- [x] Rollar kodda (`accounts/roles.py`): Superadmin = `is_superuser`; guruhlar Kontent-menejer, Analitik, Ijarachi har `migrate` dan keyin jadvaldan qayta quriladi (`manage.py sync_roles`)
- [x] Kontent-menejer: do'konlar, qavatlar, kategoriyalar, mahsulotlar, aksiyalar, markaz ma'lumoti, tasdiqlash, ijarachi kodlari, jurnalni ko'rish; foydalanuvchi va rollar yo'q
- [x] Analitik: faqat "Hisobotlar" sahifasi
- [x] Ijarachi kabineti admin ichida (dasturchi tanlovi): Mening do'konim (telefon, Telegram, ish vaqti), Mahsulotlarim, Aksiyalarim, So'rovlarim (tarix); faqat o'z do'koni; o'chirish yo'q
- [x] Hammasi tasdiqqa tushadi (TZ 5: tasdiqlanmagan ma'lumot chiqmaydi); narx darhol — botdagi qoida bilan bir xil (PRD U9, OPEN_QUESTIONS #9)
- [x] Superadmin foydalanuvchi sahifasida "Ijarachi do'koni" ni tanlaydi: staff va Ijarachi guruhi o'zi beriladi, olib tashlansa huquq yo'qoladi
- [x] Testlar: 16 ta (har rolning kirishi, boshqa do'konga POST, tasdiq oqimi, noto'g'ri telefon va sana)
- [x] Admin uchun 2FA (TZ 7) — TOTP (1.6.0); ijarachi `/admin/` ga hali faqat parol bilan kiradi (OPEN_QUESTIONS #40, #47)

## Stage 9 — Analitika (TZ 3, 8; dasturchi tanlovi 2026-12-18) · 1.4.0
**Maqsad:** qidiruv, kartochka, aloqa bosishlari va aksiya ko'rishlari kun/hafta/oy bo'yicha hisobotda.
- [x] `Event` modeli: shaxsiy ma'lumot yo'q (IP, cookie, id saqlanmaydi); kanal: sayt, Mini App, bot
- [x] `POST /api/events` (Django, tekshiruv + cheklov) ← Next.js `/api/events` (har tashrifchiga 60/daqiqa)
- [x] Sayt: qidiruv (yozish to'xtagach 1 s, bir xil so'z bir marta), do'kon kartochkasi, telefon va Telegram bosilishi, aksiyalar sahifasi; bot: qidiruv, kartochka, aksiyalar
- [x] "Hisobotlar" sahifasi: davr (kun 14, hafta 12, oy 12) va kanal tanlovi; muvaffaqiyatli qidiruv %, qidiruv → kartochka %, kartochka → aloqa %, eng ko'p qidirilganlar, topilmaganlar, do'konlar reytingi, kontent to'liqligi
- [x] Testlar: backend 10 ta, frontend 3 ta; brauzerda hodisalar bazaga tushishi tekshirildi
- [ ] QR o'tishlari va xarita xatolari (TZ 8) — QR navigatsiya TZ ning 2-bosqichida; haftalik/oylik hisobotni yuborish (TZ 8) — kimga va qanday, buyurtmachi aytadi (OPEN_QUESTIONS #41)

## Stage 10 — Admin panel: tushunish va reja (dasturchi topshirig'i 2026-12-18, 1-bosqich) · hujjat, versiyasiz
- [x] Joylashuv: alohida `admin/` (decisions.md, APPROVED)
- [x] Arxitektura, kirish oqimi, sahifalar xaritasi, API ro'yxati (bor / yo'q), yangi modellar — ARCHITECTURE.md §3.2
- [x] Rollar bo'yicha vazifalar, qabul mezonlari, ASSUMPTION A1–A9 — PRD.md §16
- [x] Tadqiqot: 2FA, fayl saqlash, SVG xavfsizligi, grafiklar — RESEARCH.md §10

## Stage 11 — Admin: dizayn tizimi (2-bosqich) · 1.5.0
- [x] `admin/` Next.js 16.5.3 + TypeScript skeleti, docker-compose xizmati (port 3001), xavfsizlik sarlavhalari (noindex, DENY), robots disallow
- [x] Tokenlar `frontend/app/tokens.css` dan (bir manba, test bilan), zichroq o'lchamlar, holat ranglari, qorong'i rejim (tizim bo'yicha + tanlov)
- [x] Komponentlar: jadval, filtr paneli, forma, modal, toast, badge, bo'sh holat, yuklanish, sahifalash — namuna sahifasi `/uz/design-system`, `/ru/design-system`
- [x] Brauzerda: 1280 px yorug' va qorong'i, 375 px ruscha qorong'i (gorizontal skroll yo'q), modal fokus va Esc, xato toast; testlar: admin 44, frontend 99, backend 102; `next build` o'tdi

## Stage 12 — Admin uchun backend API (alohida bosqich) · 1.6.0
- [x] Auth: login, CSRF, django-otp TOTP, tiklash kodlari, logout, `me`; cheklov (10 urinish / 15 daqiqa / IP, parol va kod qadamlari alohida)
- [x] Audit jurnali (eski → yangi) va servis qatlami (`audit/`, o'zgarish bilan bitta tranzaksiyada)
- [x] CRUD: do'konlar (+rasmlar), qavatlar/zonalar (+SVG tozalash), aksiyalar (+banner), kontent (+bannerlar, video), ijarachi takliflari, foydalanuvchilar
- [x] Moderatsiya API (`Submission.before`), analitika JSON + CSV, dashboard
- [x] Har endpoint uchun rol testlari (ruxsatsiz → 403): 45 yangi test, jami 147; `admin/` proxy orqali haqiqiy kirish sinovi
- Qolgan (keyingi bosqichlarga): yuklangan rasm, reja va bannerlarni ommaviy saytda ko'rsatish (hozir sayt eski `photo_url`, `svg_file`, `banner_url` ni o'qiydi); ishlab chiqarishda fayl saqlash (#46); taklif deep link (#49)

## Stage 13 — Admin sahifalari (3-bosqich) · 1.7.0
Dasturchi 2026-12-18 da ikkiga bo'ldi: **13a** — Do'konlar + Moderatsiya + Aksiyalar, to'xtash; **13b** — qolganlari.
- [x] 13a: Layout (sidebar + header, telefonda menyu tortmasi), kirish sahifalari (parol → 2FA ulash/kod → tiklash kodlari; ularsiz panel ochilmaydi, shuning uchun 13a ga kiritildi)
- [x] 13a: Do'konlar (ro'yxat: qidiruv, qavat/kategoriya/holat filtri, saralash, sahifalash; forma; rasm yuklash/o'chirish; o'chirishni tasdiqlash)
- [x] 13a: Moderatsiya (ro'yxat: holat/turi/do'kon; eski ↔ yangi jadvali; tasdiqlash; sabab bilan rad etish)
- [x] 13a: Aksiyalar (ro'yxat: holat/do'kon/qidiruv; forma Toshkent vaqtida; banner yuklash; o'chirishni tasdiqlash)
- [x] 13b (dasturchi tartibida): Qavatlar/xarita (zona → do'kon, SVG reja yuklash va tekshiruv) → Dashboard → Analitika (davr/kanal, grafik + jadval ko'rinishi, CSV) → Kontent (SC ma'lumoti, bannerlar) → Ijarachilar (taklif kodlari, bog'langan akkauntlar) → Foydalanuvchilar (yaratish, rol, bloklash, 2FA ni tiklash, hamma qurilmalardan chiqarish) → Audit (filtrlar, eski → yangi)
- [x] Grafiklar (dataviz: bitta rang, bitta o'q, jadval ko'rinishi, klaviatura tooltip), matnlar uz/ru
- [x] Hisob sahifasi (o'z parolini o'zgartirish, tiklash kodlarini yangilash) — 1.8.0; kodlar parol bilan (1.9.0)
- [x] Demo ma'lumot belgisi: panelda DEMO (`is_demo`, faqat seed_demo qo'yadi) — 1.8.0; soxta analitika hodisasi qo'shilmadi
- [x] Kamchiliklar tekshiruvi (2026-12-18) bo'yicha 9 ta tuzatish (dasturchi topshirig'i 2026-12-19): `/admin/` faqat superadmin + 2FA va ijarachi; 1.0.0–1.7.0 relizlari; admin yuklagan rasm, reja, banner, matn saytda; Kategoriyalar sahifasi; sahifa ko'rishlar analitikada; CSV/Excel import (avval tekshiruv); JSON-LD; maxfiylik siyosati uchun joy (matn buyurtmachidan, OPEN_QUESTIONS #51); `admin/README.md` va README skrinshotlari
- [x] Django `/admin/` ga o'tish (dasturchi qarori 2026-12-18): kontent-menejer va analitikning `/admin/` ga kirishi ularning sahifalari tayyor bo'lgach yopiladi; superadmin uchun `/admin/` 2FA bilan (django-otp `OTPAdminSite`) — 2FA ni ulash sahifasi (`/login/setup`) tayyor bo'lgach. Ijarachi kabineti Mini App tayyor bo'lgach yopiladi — bajarildi 1.10.0 (2026-12-22): kabinet Mini App'da, `/admin/` faqat superadmin

## Stage 14 — Admin: tekshirish va sayqal (4-bosqich) · 1.9.0
Eslatma: 1.8.0 versiyasi 2026-12-19 dagi 4 kamchilik tuzatishiga berildi, shuning uchun bu stage 1.9.0.
- [x] Telefon (375 px) va planshet (768 px): 14 sahifada gorizontal skroll yo'q, nomsiz tugma/havola/maydon 0, `alt` siz rasm 0, takroriy `id` 0, har sahifada bitta `h1` (2026-12-20, brauzerda skript bilan); telefonda topbar 187 px sticky edi → skroll bilan ketadi (1.9.0)
- [ ] design-critique (skrinshotlar bo'yicha), kontrast o'lchovi (WCAG 2.1 AA), xato/bo'sh/uzun matn holatlari — qilinmadi

## Stage 15 — Admin: sifat va xavfsizlik (5-bosqich) · 1.9.0
- [x] security-review (rollar, CSRF, 2FA, audit, fayl yuklash): mustaqil ko'rik 2026-12-19, 1 HIGH + 2 MEDIUM + 5 LOW; L4 dan boshqasi 1.9.0 da tuzatildi (L4 — OPEN_QUESTIONS #52)
- [x] `admin/README.md` (1.7.0, 1.8.0 da yangilandi)
- [ ] testing-strategy hujjati; vitest hozir 72 test (lib: ruxsat, nav, xatolar, import, tokenlar), komponent testlari yo'q

## MVP dan keyin (rejalashtirilmagan, buyurtmachi tasdig'i kerak)
- 2FA, QR navigatsiya, ijarachi uchun kengaytirilgan analitika (TZ 2-bosqich)
- To'lov va marketplace: yuridik shaxs/YTT hal bo'lgach (OPEN_QUESTIONS #5)
