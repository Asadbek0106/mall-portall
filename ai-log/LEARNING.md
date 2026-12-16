# Bilim bo'shliqlari jurnali (Learning log)

> AI siz so'ramagan texnik qaror qilganda yoki siz bilmagan narsa chiqqanda shu yerga yozadi.
> Bu fayl portfoliongizning eng qimmatli qismi: u nimani **o'rganganingizni** ko'rsatadi.
> `savol` buyrug'i bilan `needs review` mavzulari bo'yicha o'zingizni tekshiring.

<!-- Format:
## YYYY-MM-DD — <Mavzu> (masalan: SQLite va PostgreSQL)
- **Faza / stage:**
- **Qaror / vaziyat:** nima bo'ldi
- **Nega:** oddiy tilda tushuntirish
- **Muqobil:** nima tanlanmadi va qachon u yaxshiroq bo'lardi
- **Tekshiruv savoli:** ...
- **Holat:** needs review | understood
-->

## 2026-12-15 — MVP va doirani qisqartirish (scope)
- **Faza / stage:** 1
- **Qaror / vaziyat:** Buyurtmachi TZ si 8–13 haftalik, bizda 1–2 hafta. MVP = sayt, katalog, xarita, aksiyalar, admin. Bot, Mini App, kabinet keyin.
- **Nega:** Hammasini yarim qilgandan ko'ra kichik qismni to'liq va ishlaydigan qilib topshirish yaxshiroq. Qaror `decisions.md` da.
- **Muqobil:** Hamma modulni sayoz qilish. Muddat uzoq yoki jamoa katta bo'lsa to'g'ri bo'lardi.
- **Tekshiruv savoli:** Nega marketplace va to'lovni MVP ga kiritmadik?
- **Javob (dasturchi):** to'lov uchun yuridik shaxs yoki YTT kerak, buni oxirida mijozning o'ziga ulaymiz. To'g'ri, yuridik sabab to'liq. Qo'shimcha sabablar: muddat 1–2 hafta va TZ o'zi ham tasdiqlangan iqtisodsiz marketplace ni MVP ga kiritmaslikni aytadi.
- **Holat:** understood

## 2026-12-15 — ASSUMPTION va ochiq savollar bilan ishlash
- **Faza / stage:** 1
- **Qaror / vaziyat:** Buyurtmachiga savol berib bo'lmaydi, shuning uchun noaniq joylar (uzilgan xabar, "to'lov moslashgan") OPEN_QUESTIONS.md ga yozildi va PRD da ASSUMPTION deb belgilandi.
- **Nega:** Jim turib qaror qilsak, keyin kim nimani taxmin qilgani yo'qoladi va xato qimmatga tushadi.
- **Muqobil:** Taxminni yashirish. Hech qachon yaxshi emas.
- **Tekshiruv savoli:** ASSUMPTION bilan ochiq savolning farqi nima?
- **Holat:** needs review

## 2026-12-15 — Tadqiqotda manbaga ishonch darajasi
- **Faza / stage:** 2
- **Qaror / vaziyat:** Hosting limitlari bo'yicha bloglar bir-biriga zid chiqdi (Fly.io, Railway). Rasmiy domenlar (neon.com, supabase.com, render.com) bilan qayta qidirdim va zid joylarni 🔴 deb belgilab, tavsiyaga kiritmadim.
- **Nega:** Vendor va affiliate bloglar manfaatdor bo'lishi mumkin; narx va limit tez o'zgaradi. Faktni manbasi va sanasi bilan yozish, fikrni alohida yozish xatoni kamaytiradi.
- **Muqobil:** Birinchi topilgan blogga ishonish. Tez, lekin eskirgan ma'lumotga olib keladi.
- **Tekshiruv savoli:** Nega Render ning bepul Postgres ini emas, Neon ni tavsiya qildim?
- **Holat:** needs review

## 2026-12-15 — Django admin va model tarjimasi (modeltranslation)
- **Faza / stage:** 2 (tavsiya, Faza 3 da qaror)
- **Qaror / vaziyat:** Django ning admin paneli TZ talabini qoplaydi; Django yadrosi model ma'lumotini (do'kon nomi) tarjima qilmaydi, buning uchun uchinchi tomon paketi kerak.
- **Nega:** Interfeys matni (.po fayllar) va baza ma'lumoti (har til uchun alohida maydon) har xil muammo.
- **Muqobil:** FastAPI + o'zimiz yozgan admin: ko'proq ish, 1–2 haftaga og'ir.
- **Tekshiruv savoli:** Interfeys tarjimasi bilan do'kon nomi tarjimasi nega har xil usulda saqlanadi?
- **Holat:** needs review

## 2026-12-15 — Dasturchi mening tavsiyamni o'zgartirdi: Next.js + Vercel + Railway + Neon
- **Faza / stage:** 2 → 3
- **Qaror / vaziyat:** Men Django monolit tavsiya qildim; dasturchi frontend Next.js, deploy Vercel/Railway/Neon deb qaror qildi. Qaror dasturchiniki, `decisions.md` ga yozildi.
- **Nega:** Tavsiya va qaror boshqa narsa. Ikki loyiha (frontend + API) ko'proq setup, lekin zamonaviy stack va TZ tavsiyasiga mos. Xavf: 1–2 hafta muddat va Vercel Hobby shartlari.
- **Muqobil:** Django monolit (kamroq qismlar, admin tayyor).
- **Tekshiruv savoli:** Frontend va backend alohida joyda turganda brauzer nega CORS xatosi berishi mumkin?
- **Javob (dasturchi):** sahifa ochilgan manzildagi JS boshqa manzil javobini faqat o'sha server ruxsat bersa o'qiy oladi; ruxsat mexanizmi CORS. To'g'ri. Qo'shimcha: ruxsat server javobidagi `Access-Control-Allow-Origin` sarlavhasi bilan beriladi; Django da `django-cors-headers` ishlatamiz.
- **Holat:** understood

## 2026-12-15 — ISR (Incremental Static Regeneration) va server tomonida fetch
- **Faza / stage:** 3
- **Qaror / vaziyat:** Do'konlar kamdan-kam o'zgargani uchun sahifalar serverda tayyorlanib keshlanadi (ISR). Admin saqlaganda Django Next.js ga "yangila" deb xabar beradi (revalidate).
- **Nega:** Tez ochiladi (Lighthouse), SEO uchun yaxshi, va brauzer backend ga to'g'ridan-to'g'ri murojaat qilmagani uchun CORS kerak emas.
- **Muqobil:** Har tashrifda API dan olish (SSR yoki brauzerda): sodda, lekin sekinroq.
- **Tekshiruv savoli:** Aksiya muddati tugasa, ISR sababli u saytda yana qancha vaqt ko'rinib qolishi mumkin va buni qanday kamaytiramiz?
- **Holat:** needs review

## 2026-12-15 — Monorepo va stage tartibi
- **Faza / stage:** 3
- **Qaror / vaziyat:** Bitta repo, ichida `backend/` va `frontend/`. Eng xavfli qismlar (deploy, xarita) oldinga qo'yildi.
- **Nega:** Xavfli ishni erta qilsak, muammo oxirgi kunda emas, boshida chiqadi va rejani o'zgartirishga vaqt bo'ladi.
- **Muqobil:** Oson ishlardan boshlash: boshida tez ko'rinadi, oxirida xavf yig'iladi.
- **Tekshiruv savoli:** Nega deploy ni Stage 1 ga qo'ydik, oxiriga emas?
- **Holat:** needs review

## 2026-12-15 — Rang kontrasti (WCAG 4.5:1)
- **Faza / stage:** 3
- **Qaror / vaziyat:** Dizayn A ning bronza rangi fonida kontrast 3.6 chiqdi. Matn uchun kamida 4.5 kerak, shuning uchun ranglarni to'qlashtirdik (4.85).
- **Nega:** Kontrast past bo'lsa, quyoshli joyda telefonda yoki ko'zi zaif odam matnni o'qiy olmaydi. TZ ham accessibility ni talab qiladi.
- **Muqobil:** "Chiroyli ko'rinsin" deb ochiq rang qoldirish: chiroyli, lekin o'qib bo'lmaydi.
- **Tekshiruv savoli:** Nega qizil belgi uchun talab 4.5 emas, 3 ga teng?
- **Javob (dasturchi):** mijoz e'tibor shu belgiga qaratilishini xohlagan. Qisman: qizil rangni tanlashning dizayn sababi shu. Kontrast qoidasining sababi boshqa: 4.5 faqat **matn** uchun; belgi, ikonka kabi **grafik elementlar** uchun WCAG 3:1 talab qiladi, chunki shakl matndan osonroq taniladi. Qizil belgi matn emas, grafik.
- **Holat:** needs review

## 2026-12-15 — Docker multi-stage build va compose
- **Faza / stage:** 4 / Stage 1
- **Qaror / vaziyat:** Har Dockerfile da bir nechta bosqich (stage): `dev` (compose uchun, kod o'zgarsa o'zi qayta yuklanadi) va `prod` (Railway uchun, gunicorn). docker-compose faqat lokal: Postgres + backend + frontend.
- **Nega:** Bitta fayl ikki muhitni beradi; prod image da keraksiz narsa bo'lmaydi; lokal va server bir xil Python va kutubxonalarda ishlaydi.
- **Muqobil:** Hamma narsani kompyuterga o'rnatish (Python, Node, Postgres): tezroq boshlanadi, lekin "menda ishlaydi, serverda ishlamaydi" muammosi ko'p.
- **Tekshiruv savoli:** Nega compose dagi frontend `API_URL=http://backend:8000` ishlatadi, `localhost:8010` emas?
- **Holat:** needs review

## 2026-12-15 — Port va muhit o'zgaruvchilari (PORT, .env)
- **Faza / stage:** 4 / Stage 1
- **Qaror / vaziyat:** Railway ilovaga `PORT` beradi, gunicorn shu portni o'qiydi. Maxfiy qiymatlar `.env` da (gitignore), `SECRET_KEY` bo'lmasa Django umuman ishga tushmaydi.
- **Nega:** Maxfiy kalit kodda bo'lsa, git tarixida abadiy qoladi. Standart qiymat bermaslik xatoni yashirmaydi.
- **Muqobil:** Settings ichida "default" kalit: qulay, lekin xavfli (prod da unutilsa, hamma biladigan kalit bilan ishlaydi).
- **Tekshiruv savoli:** Nega `SECRET_KEY` uchun default qiymat qo'ymadik?
- **Holat:** needs review

## 2026-12-15 — Model darajasidagi qoidalar: published(), active(), OneToOne zona
- **Faza / stage:** 4 / Stage 1
- **Qaror / vaziyat:** "Nashr qilinmagan do'kon ko'rinmaydi" va "faqat faol aksiya" qoidalari view ichida emas, model QuerySet da (`Store.objects.published()`, `Promotion.objects.active()`). Do'kon va zona `OneToOneField`: bir zonada faqat bitta do'kon.
- **Nega:** Qoida bitta joyda bo'lsa, yangi endpoint qo'shganda uni unutib bo'lmaydi; testlar shu joyni himoya qiladi. OneToOne xatoni baza darajasida to'xtatadi: ikki do'kon bitta zonaga tushmaydi (PRD M2).
- **Muqobil:** Har view da `filter(is_published=True)` yozish: bir joyda unutilsa, yashirin do'kon chiqib qoladi.
- **Tekshiruv savoli:** Agar ertaga `/api/search` endpointini yozsak, yashirin do'konlar chiqib qolmasligi uchun nimadan foydalanamiz?
- **Javob (dasturchi):** slug dan foydalanamiz, yashirin do'kon chaqirilsa 404 qaytaramiz. Qisman: 404 faqat bitta do'kon sahifasi uchun (va u allaqachon `published()` orqali ishlaydi). Qidiruv ro'yxat qaytaradi, slug yo'q; asosiysi qidiruvni `Store.objects.published()` (yoki `published_stores()`) dan boshlash, `Store.objects.all()` dan emas. Va buni test bilan himoya qilish.
- **Holat:** needs review

## 2026-12-15 — OpenAPI sxema va Swagger UI (drf-spectacular)
- **Faza / stage:** 4 / Stage 1
- **Qaror / vaziyat:** `drf-spectacular` kod (serializer va view) dan OpenAPI 3 sxemasini avtomatik yasaydi; Swagger UI shu sxemani o'qib, har endpointni brauzerda sinab ko'rish imkonini beradi. `SerializerMethodField` uchun turini kutubxona taxmin qila olmaydi, shuning uchun `@extend_schema_field` bilan aniq ko'rsatdik (masalan `{"uz","ru"}` obyekti). `spectacular --validate --fail-on-warn` sxemani tekshiradi.
- **Nega:** Frontend (Next.js) va keyin Telegram Mini App aynan qaysi maydon kelishini bilishi kerak; qo'lda yozilgan hujjat koddan tez orqada qoladi.
- **Muqobil:** drf-yasg (faqat OpenAPI 2, Django 6.0 ro'yxatda yo'q); qo'lda yozilgan README hujjati.
- **Xavfsizlik:** prod da Swagger faqat staff uchun (`IsAdminUser`), chunki u butun API xaritasini ko'rsatadi.
- **Tekshiruv savoli:** Nega `get_floor` kabi metod maydonlarga `@extend_schema_field` qo'ydik? Qo'ymasak Swagger da nima ko'rinardi?
- **Holat:** needs review

## 2026-12-15 — Next.js 16: `app/[lang]`, `proxy.ts`, Server va Client komponentlar
- **Faza / stage:** 4 / Stage 2
- **Qaror / vaziyat:** Har sahifa `app/[lang]/...` ichida; til `/uz` yoki `/ru` dan olinadi. Til ko'rsatilmagan manzilni `proxy.ts` (Next 16 da `middleware.ts` ning yangi nomi) yo'naltiradi. `params` endi Promise: `const { lang } = await params`. Ma'lumot Server Component da olinadi (`API_URL` brauzerga chiqmaydi), qidiruv esa Client Component da (`"use client"`), chunki u yozish paytida ishlaydi.
- **Nega:** Server Component da yozilgan kod va lug'atlar brauzerga yuborilmaydi, sahifa tez ochiladi; faqat interaktiv qism brauzerda ishlaydi.
- **Muqobil:** Butun sahifani client da yasab, brauzerdan backend ga so'rov yuborish: CORS kerak bo'ladi va API manzili ochiq bo'ladi.
- **Tekshiruv savoli:** Nega `StoreBrowser` boshida `"use client"` bor, `stores/page.tsx` da esa yo'q?
- **Holat:** needs review

## 2026-12-15 — Konteyner porti va host porti
- **Faza / stage:** 4 / Stage 2
- **Qaror / vaziyat:** `"8011:8000"` da chapdagi 8011 sizning kompyuteringizdagi eshik, o'ngdagi 8000 konteyner ichidagi port. Frontend konteyneri backend ga Docker tarmog'i orqali `http://backend:8000` bilan boradi.
- **Nega:** `API_URL: http://backend:8011` bo'lganda frontend "ECONNREFUSED" oldi va sahifa "ma'lumotni yuklab bo'lmadi" ko'rsatdi.
- **Muqobil:** yo'q, bu Docker qoidasi.
- **Tekshiruv savoli:** Agar host portni 9000 ga o'zgartirsak, `API_URL` o'zgaradimi?
- **Holat:** needs review

## 2026-12-15 — Interaktiv xarita: inline SVG, viewBox va pointer events
- **Faza / stage:** 4 / Stage 3
- **Qaror / vaziyat:** Qavat rejasi SVG fayl; server uni o'qib sahifaga joylaydi (`dangerouslySetInnerHTML`), brauzer kodi esa zonalarga rang, nom, `tabindex` va qizil pin qo'shadi. Kattalashtirish = SVG `viewBox` ni o'zgartirish: `viewBox="200 130 400 260"` rejaning o'rtadagi yarmini butun ekranga cho'zadi. Barmoq harakatlari `pointerdown/move/up` bilan: bitta barmoq suradi, ikkitasi orasidagi masofa o'zgarsa kattalashadi. 6 px dan kam siljish "bosish" hisoblanadi.
- **Nega:** SVG istalgan o'lchamda aniq chiqadi, har zona alohida element bo'lgani uchun bosiladi va klaviatura bilan tanlanadi; matematik qism sof funksiyalarda, shuning uchun test qilinadi.
- **Muqobil:** svg-pan-zoom (+Hammer.js), Leaflet; rasm + `<map>` maydonlari.
- **Xavfsizlik:** `dangerouslySetInnerHTML` faqat o'zimizning fayllar uchun; fayl nomi tekshiriladi, testda `<script` yo'qligi tekshiriladi.
- **Tekshiruv savoli:** Nega pin o'lchamini `unitsForPixels` bilan hisobladik? Hisoblamasak kattalashtirganda pin bilan nima bo'lardi?
- **Javob (2026-12-16):** dasturchi javobni so'radi, o'zi javob bermadi; mentor tushuntirdi: pin reja birliklarida chiziladi, kattalashtirganda reja bilan birga kattalashib zonani yopib qo'yardi (4x da 4 barobar), kichraytirganda telefonda ko'rinmay qolardi; `unitsForPixels` har doim ~40 px chiqaradi.
- **Holat:** needs review

## 2026-12-16 — Code splitting: `next/dynamic` + `ssr: false` va 3D sahna
- **Faza / stage:** 4 / 3D demo
- **Qaror / vaziyat:** three.js va React Three Fiber faqat `/uz/3d` sahifasida, faqat brauzerda, sahifa 3D ni tanlagandan keyin yuklanadi: `dynamic(() => import("./Scene"), { ssr: false })`. Prod build da three.js bitta alohida chunk (254 KB gzip) bo'lib chiqdi va boshqa sahifalarning boshlang'ich skriptlarida yo'q.
- **Nega:** Lighthouse mobil >= 80 talabi: 3D kodi boshqa sahifalarni sekinlashtirmasligi kerak. `ssr: false` chunki WebGL serverda yo'q. Qoidalar (qaysi do'kon ajraladi, kamera qayerga boradi) alohida sof funksiyalarda, shuning uchun GPU siz test qilinadi.
- **Muqobil:** oddiy `import` (three.js shu sahifaning asosiy bundle iga tushadi, sahifa ochilishi sekinlashadi); 3D ni har sahifaga qo'yish.
- **Qo'shimcha:** kamera silliqligi `k = 1 - exp(-dt * tezlik)`: kadr tezligi 30 yoki 120 fps bo'lsa ham harakat bir xil davom etadi.
- **Tekshiruv savoli:** Agar `Scene` ni `dynamic` emas, oddiy `import Scene from "./Scene"` bilan ulasak, `/uz/stores` sahifasiga ta'sir qiladimi, `/uz/3d` gachi? Nega?
- **Holat:** needs review

## 2026-12-16 — Instancing (draw call) va kamerani qutiga sig'dirish
- **Faza / stage:** 4 / 3D demo
- **Qaror / vaziyat:** Rasmdagi fasad ~300 ta takrorlanuvchi bo'lakdan iborat (oyna, rom, daraxt, mashina). Ularni drei `<Instances>` bilan chizdik: bir xil turdagi hamma bo'lak GPU ga bitta buyruq (draw call) bilan boradi, jami ~15 ta. Kamera esa tanlangan obyekt qutisining 8 burchagi ham kadrga sig'adigan masofani hisoblaydi (`fitBoxDistance`).
- **Nega:** Telefon uchun eng qimmat narsa ko'pincha uchburchaklar soni emas, draw call lar soni. 300 ta alohida mesh = 300 draw call, kadr tezligi tushadi. Shar o'rniga quti bilan sig'dirish uzun binoni telefonda katta ko'rsatadi.
- **Muqobil:** har bo'lak alohida `<mesh>` (oson yoziladi, lekin sekin); tayyor glTF model (chiroyli, lekin 3D modelchi va katta fayl kerak).
- **Tekshiruv savoli:** 4 ta blokda 40 tadan oyna bor. Har oyna alohida `<mesh>` bo'lsa nechta draw call bo'ladi, `<Instances>` bilan-chi?
- **Holat:** needs review

## 2026-12-16 — Rate limiting va on-demand revalidation
- **Faza / stage:** 4 / Stage 2 va 5
- **Qaror / vaziyat:** Admin login: bir IP 15 daqiqada 10 ta urinish, keyin 429. Ommaviy API: 120 so'rov/daqiqa (DRF throttling). Adminda saqlanganda Django frontendga maxfiy kalit bilan POST yuboradi, sahifalar darhol yangilanadi.
- **Nega:** Cheklovsiz login parolni cheksiz taxmin qilishga ruxsat beradi (brute force). Revalidate esa 60 soniya kutmasdan o'zgarishni ko'rsatadi; kalit bo'lmasa har kim saytni qayta qurishga majburlab, serverni band qilishi mumkin.
- **Muqobil:** django-axes kutubxonasi (kuchliroq, lekin yangi jadval va bog'liqlik); faqat 60 soniyalik ISR (oddiy, lekin admin "o'zgarmadi" deb o'ylaydi).
- **Tekshiruv savoli:** Nega IP ni `X-Forwarded-For` sarlavhasidan to'g'ridan-to'g'ri olmaymiz? Hujumchi nima qila oladi?
- **Holat:** needs review

## 2026-12-16 — Dizayn tokenlari: primitiv → semantik → komponent
- **Faza / stage:** 4 / dizayn tizimi
- **Qaror / vaziyat:** Ranglar va o'lchamlar `tokens.css` da 3 qatlamda: palitra (`--bronze-600`), vazifa (`--color-accent`), komponent (`--button-height`). Komponentlar faqat vazifa nomini ishlatadi.
- **Nega:** Qorong'i rejimda faqat semantik qatlam almashadi, komponentlarga tegilmaydi. Mijoz rangni o'zgartirsa, bitta qator o'zgaradi. Kontrast (WCAG) har juftlik uchun bir marta hisoblanadi.
- **Muqobil:** har komponentda hex rang (tez yoziladi, lekin o'zgartirish va qorong'i rejim qiyin); Tailwind (tayyor shkala, lekin ishlayotgan sahifalarni qayta yozish kerak).
- **Tekshiruv savoli:** Nega tugma CSS ida `--bronze-600` emas, `--color-accent` yozamiz? Qorong'i rejimda nima bo'ladi?
- **Holat:** understood (2026-12-16: "Tugma CSS'ida hech narsa o'zgarmaydi, faqat --color-accent boshqa palitra rangiga ishora qiladi" — to'g'ri)

## 2026-12-16 — Accessibility: skip link, bosish nuqtasi, holatlardagi kontrast
- **Faza / stage:** 4 / Stage 5 (sifat)
- **Qaror / vaziyat:** WCAG 2.1 AA bo'yicha 7 sahifa tekshirildi. Tuzatildi: "Asosiy mazmunga o'tish" havolasi (2.4.1), menyu, til, "Xaritada", telefon havolalari 44 px (oldin 20–39 px), hero yorqin joyida matn 3.7 → 5.2, hero tugmasining hover holati 2.3 → 9.0, hero ichidagi fokus halqasi ko'rinadigan rangda, aksiyalar sahifasida h1 → h3 sakrashi.
- **Nega:** Klaviatura foydalanuvchisi har sahifada menyuni qayta-qayta o'tmasligi kerak; barmoq 44 px dan kichik joyga xato bosadi; kontrast faqat oddiy holatda emas, hover va fokusda ham kerak.
- **Muqobil:** axe yoki Lighthouse kabi tayyor vosita (aniqroq, lekin internet kerak edi, u yo'q edi); faqat avtomatik tekshiruv (gradient ustidagi matn va fokusni ko'rmaydi).
- **Tekshiruv savoli:** Nega skript gradient ustidagi matn kontrastini o'lchay olmaydi va biz uni qanday tekshirdik?
- **Holat:** needs review

## 2026-12-16 — Normalize va adapt: qattiq qiymatlardan tokenlarga, mobil menyu
- **Faza / stage:** 4 / Stage 5 (sifat)
- **Qaror / vaziyat:** globals.css dagi 23 ta qattiq rang, 27 ta shrift o'lchami va radiuslar tokenlarga ko'chirildi (xarita va hero uchun alohida komponent tokenlari). Telefonda menyu bir qatorda suriladi; planshetda filtrlar 2 ustun; bosh sahifada ish vaqti/qo'ng'iroq qatori va kategoriya sonlari.
- **Nega:** Rang bir joyda o'zgarsa, butun sayt bir xil o'zgaradi (dark mode ham shu tufayli ishlaydi). Menyu ikki qatorga tushib, kontentni 150 px pastga surayotgan edi.
- **Muqobil:** hamburger menyu (bir bosish ko'proq, JS kerak); pastki tab-bar (Telegram Mini App paneliga to'qnashadi).
- **Tekshiruv savoli:** Nega hero ranglari `--color-*` emas, alohida `--hero-*` tokenlarida turibdi?
- **Holat:** needs review
