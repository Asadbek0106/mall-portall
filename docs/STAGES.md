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
- [ ] svg-pan-zoom: sensor, chimchilab kattalashtirish, tugmalar (TEKSHIRILADI: sensor va React bilan ishlashi)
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
- [ ] SEO: meta-teglar, `sitemap.xml`, har do'kon uchun URL (F14, vaqt bo'lsa)
- [x] Accessibility tekshiruvi (klaviatura, kontrast, alt-matn): WCAG 2.1 AA, 7 sahifa 360 px da, topilganlar tuzatildi (2026-12-16); ekran o'qigich (NVDA/TalkBack) bilan qo'lda sinov qoldi
- [ ] Mobil Lighthouse Performance ≥ 80 (PRD M4), natijani yozish
- [x] Admin login urinishlariga cheklov (IP ga 15 daqiqada 10) va API throttling (120/min), testlar bilan (2026-12-16)
- [ ] Xavfsizlik: CORS va muhit o'zgaruvchilari tekshiruvi, maxfiy kalit `NEXT_PUBLIC_` da emasligi
- [ ] Mustaqil ko'rib chiqish: auth va ommaviy endpointlar diff ini yangi sessiya yoki boshqa vosita bilan tekshirib, natijani yozish (AGENTS.md)
- [ ] `docs/DEPLOY.md` (qayta deploy va **rollback**), README skrinshotlari (demo ma'lumot)
- [ ] 2FA ni qo'shish MVP dan keyin (qaror: login/parol hozircha)
**Tayyor deb hisoblanadi:**
- [ ] Jonli URL README da; `/health` ishlaydi; testlar o'tadi
- [ ] PRD M1–M5 mezonlari tekshirilgan va natija yozilgan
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

## MVP dan keyin (rejalashtirilmagan, buyurtmachi tasdig'i kerak)
- Ijarachi kabineti, tovarlar va narx qoidasi (PRD F16, F17)
- Telegram bot va Mini App (F18), analitika (F19), 2FA
- To'lov va marketplace: yuridik shaxs/YTT hal bo'lgach (OPEN_QUESTIONS #5)
