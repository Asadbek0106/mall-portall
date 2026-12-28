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

## 2026-12-16 — 3D sifati: soyalar, procedural teksturalar va sifat darajalari
- **Faza / stage:** 4 / 3D demo boyitish
- **Qaror / vaziyat:** Sahnaga osmon shaderi, quyosh soyasi, kod bilan yasalgan teksturalar (asfalt, plitka, maysa, tosh, kafel), favvora, fonarlar, gulzorlar, yuruvchi odamlar va mashinalar, kun/tun, qavat ochilganda do'kon ichidagi jihozlar qo'shildi. Hammasi kodda: rasm yoki model fayli yo'q. Sifat avtomatik: kuchli qurilmada hammasi, o'rtachada kamroq odam va kichik soya xaritasi, sustida soyasiz va harakatsiz.
- **Nega:** Rasm yoki model fayllari litsenziya va yuklanish hajmi muammosini keltiradi (bitta glTF 1–5 MB). Seeded funksiya har safar bir xil piksel beradi, shuning uchun test qilinadi. Soya eng qimmat qism, shuning uchun birinchi bo'lib o'chiriladi.
- **Muqobil:** tayyor glTF model va foto teksturalar (chiroyliroq, lekin og'ir va litsenziya kerak); Blender'da "bake" qilingan yorug'lik (sifatli, lekin qo'shimcha vosita va build bosqichi).
- **Tekshiruv savoli:** Nega sifat pasayganda birinchi bo'lib soyalar o'chiriladi va bu sahnani har kadrda qanchalik yengillashtiradi?
- **Holat:** needs review

## 2026-12-16 — Xatoni topish: tasodifiy moslik va kutubxona hisoblagichi
- **Faza / stage:** 4 / 3D demo boyitish
- **Qaror / vaziyat:** 3D sahna yuklangandan ~12 soniya keyin ro'yxatga o'tib ketardi. Avval tun tugmasi, keyin yulduzlar aybdor deb o'yladim, chunki vaqt tasodifan mos kelgan edi. Har bir holat o'zgarishiga vaqt belgisi qo'yib, drei kodini o'qib, haqiqiy sabab topildi: `PerformanceMonitor` yaxshi fps natijasini ham "flipflop" deb sanaydi, `flipflops={3}` bo'lganda 4-o'lchovda (~12 s) `onFallback` ishlaydi. Bu xato birinchi 3D versiyadan beri bor edi. Tuzatildi: faqat `onDecline` sifatni pasaytiradi, canvas o'chirilayotgandagi "kontekst yo'qoldi" hodisasi e'tiborsiz qoldiriladi.
- **Nega:** Har safar bir xil vaqtda (10–13 s) takrorlanadigan xato odatda taymer yoki hisoblagich bo'ladi, GPU nosozligi emas. Kutubxona hujjati qisqa bo'lsa, manba kodi aniq javob beradi.
- **Muqobil:** sahnani soddalashtirish (sababni bilmay turib sifatni yo'qotish va xato baribir qolardi).
- **Tekshiruv savoli:** Nega "har safar 12 soniyada" degan belgi bizni GPU'dan ko'ra taymer yoki hisoblagichga qarashga undashi kerak?
- **Holat:** needs review

## 2026-12-16 — Raqobatchini tahlil qilish: ko'rinishni emas, o'zaro ta'sirni (interaction) olish
- **Faza / stage:** 4 / 3D demo
- **Qaror / vaziyat:** crmdev.uz dagi 3D katalog brauzerda bosib ko'rildi: bino bosilganda u o'z ko'rinishida qoladi, chapda qavat tanlagich (7…1, "Barcha qavatlar") chiqadi, qavat tanlansa faqat o'sha qavat kesimi qoladi. Biz shu **tartibni** o'z kodimiz bilan qildik: bino darajasida tosh devor va fasad, devorni bossang shu balandlikdagi qavat ochiladi, qavatda faqat o'sha qavat, sahna ichida 3/2/1/bino tugmalari. Ularning kodi, modeli yoki rasmi olinmadi.
- **Nega:** Foydalanuvchilar boshqa saytlarda o'rgangan usulni kutadi (Jakob qonuni). Tanish tartib tushuntirishsiz tushuniladi. O'zaro ta'sirni (qaysi bosish nimaga olib keladi) nusxalash qonuniy va foydali; dizayn fayllari, kod va rasmlar esa birovning mulki.
- **Muqobil:** o'zimizcha shisha "cutaway" (bizga tushunarli edi, lekin dasturchi uni "to'rtburchak chiqyapti" deb o'qidi).
- **Tekshiruv savoli:** Raqobatchi saytidan nimani olish mumkin va nimani olish mumkin emas? Bittadan misol keltiring.
- **Holat:** needs review

## 2026-12-17 — CSS oʻzgaruvchilari merosi va "bosiladigan koʻrinish"
- **Faza / stage:** 4 / Stage 5 (sifat)
- **Qaror / vaziyat:** /3d sahifasi sayt ranglariga oʻtdi, lekin sahna ustidagi yorliqlar qorongʻi qoldi: `.d3-stage` ichida `--d3-*` qayta berildi. "Konseptual vizualizatsiya" yozuvi baribir qorongʻi matn bilan chiqdi (kontrast 1.08): `color` ota elementda allaqachon hisoblangan edi. Xaritadagi lift/eskalator/kirish tugmaga aylantirildi.
- **Nega:** CSS oʻzgaruvchisi meros boʻladi, lekin undan hisoblangan `color` qiymati ham meros boʻladi — bola ichida oʻzgaruvchini almashtirish oʻz-oʻzidan rangni oʻzgartirmaydi. Tugmaga oʻxshagan, lekin ishlamaydigan narsa foydalanuvchi uchun "buzilgan".
- **Muqobil:** har overlay klassiga alohida rang yozish (koʻp takror); belgilarni olib tashlash (foydali moʻljallar yoʻqoladi).
- **Tekshiruv savoli:** `.d3-stage { --d3-text: #fff }` yozsak, nega undagi oddiy `<p>` matni oq boʻlmaydi va qanday tuzatamiz?
- **Holat:** needs review

## 2026-12-17 — Yagona manba (single source of truth), migration va bino modeli
- **Faza / stage:** 4 / Stage 5
- **Qaror / vaziyat:** Backendga `Building` modeli qo'shildi (migration `0002_buildings`): `Floor.building`, qavat raqami endi bino ichida noyob (`UniqueConstraint(building, number)`). 3D dagi ma'lumot (`data.ts`) yagona manba: skript undan backend seed uchun JSON va 12 ta SVG reja yasaydi; testlar nusxa eskirsa yiqiladi.
- **Nega:** Bir xil ma'lumotning ikki nusxasi (TS va Python) albatta ajralib ketadi — sayt va 3D turli do'konlarni ko'rsatardi. Migration esa bazadagi jadvalni xavfsiz o'zgartiradi: avval `null=True` bilan qo'shiladi, keyin seed to'ldiradi.
- **Muqobil:** generatorni Pythonda qayta yozish (ikki kod, ikki xato manbai); faqat frontendda bino (backend API bino bilmasdi, admin bino tanlay olmasdi).
- **Tekshiruv savoli:** Nega `Floor.number` dagi `unique=True` ni olib tashlab, o'rniga `UniqueConstraint(fields=["building", "number"])` qo'ydik?
- **Holat:** needs review

## 2026-12-17 — Telegram bot: webhook vs polling, secret_token, holatli dialog
- **Faza / stage:** 4 / Stage 6
- **Qaror / vaziyat:** Bot Django ichida yozildi (`backend/bot/`), kutubxonasiz: Bot API oddiy HTTPS POST. Lokalda `run_bot_polling` (bot o'zi Telegramdan so'raydi), serverda webhook (Telegram bizga yuboradi) + `X-Telegram-Bot-Api-Secret-Token` tekshiruvi. Ijarachi dialogining qadami `BotUser.state` da, javoblar `draft` (JSON) da saqlanadi. Ijarachi faqat o'z do'koni: har amalda `store=self.store` bilan qidiriladi.
- **Nega:** Kerakli metodlar ~8 ta; mantiq Django modellari ustida, testlar tokensiz (FakeClient). Polling uchun ochiq HTTPS manzil kerak emas.
- **Muqobil:** aiogram 3 (asinxron, sinxron Django bilan ko'prik kerak), pyTelegramBotAPI (qo'shimcha paket).
- **Tekshiruv savoli:** Nega webhook so'rovidagi maxfiy satrni `==` bilan emas, `hmac.compare_digest` bilan solishtiramiz, va nega xato bo'lsa ham Telegramga 200 qaytaramiz?
- **Javob (2026-12-17, dasturchi bilmadi, tushuntirildi):** `==` birinchi farq qilgan belgida to'xtaydi, javob vaqtidan hujumchi satrni belgima-belgi topishi mumkin (timing attack); `compare_digest` har doim bir xil vaqt sarflaydi. 200 qaytarilmasa, Telegram o'sha update ni qayta-qayta yuboradi va bot tiqilib qoladi; xato logga yoziladi.
- **Holat:** needs review

## 2026-12-17 — Telegram Mini App: initData imzosi (HMAC) va "ishonma, tekshir"
- **Faza / stage:** 4 / Stage 7
- **Qaror / vaziyat:** Mini App = sayt Telegram ichida. Telegram saytga `initData` beradi (foydalanuvchi id, til, `auth_date`, `hash`). Brauzerdagi ma'lumotni har kim soxtalashtira oladi, shuning uchun u serverga yuboriladi va Django bot tokeni bilan imzoni qayta hisoblaydi (`bot/miniapp.py`). Mos kelsa va 24 soatdan eski bo'lmasa — haqiqiy.
- **Nega:** TZ 6 talabi; token faqat serverda, brauzerga chiqmaydi. `initDataUnsafe` ni hech qachon tekshiruvsiz ishlatmaymiz.
- **Muqobil:** Ed25519 `signature` tekshiruvi (token kerak emas, faqat bot id) — uchinchi tomon servislar uchun; bizda token bor.
- **Tekshiruv savoli:** Hujumchi `initData` dagi `user.id` ni boshqa raqamga almashtirsa, server buni qanday biladi?
- **Holat:** needs review

## 2026-12-18 — Rollar (RBAC), "eng kam huquq" va proxy modellar
- **Faza / stage:** 4 / Stage 8
- **Qaror / vaziyat:** Rollar Django guruhlari: Superadmin = `is_superuser`, qolgan uchta guruhning ruxsatlari `accounts/roles.py` dagi jadvaldan har `migrate` dan keyin qayta yoziladi. Ijarachi kabineti admin ichida: `MyProduct` kabi proxy modellar o'sha jadvalni ishlatadi, lekin ro'yxat `store=ijarachining do'koni` bilan filtrlanadi va saqlash `Submission` yaratadi (tasdiqsiz chiqmaydi).
- **Nega:** "Eng kam huquq" (least privilege): har kim faqat ishiga kerakli narsani ko'radi — kontent-menejer foydalanuvchi yarata olmaydi, demak o'ziga superadmin huquqini bera olmaydi. Ruxsat kodda bo'lsa, u code review va testdan o'tadi; qo'lda belgilangan ruxsat esa jim o'zgarib ketadi.
- **Muqobil:** har view da `if user.role == ...` (bitta unutilgan tekshiruv — boshqa do'kon ma'lumoti ochiladi); saytda alohida kabinet (yangi login, sessiya, CSRF).
- **Tekshiruv savoli:** Nega Kontent-menejerga `auth.user` ni o'zgartirish ruxsatini bermadik — u "faqat bitta ijarachi yaratib qo'ysa" nima bo'lishi mumkin edi?
- **Holat:** needs review

## 2026-12-18 — Analitika: hodisa (event), voronka (funnel) va shaxsiy ma'lumotsiz sanash
- **Faza / stage:** 4 / Stage 9
- **Qaror / vaziyat:** Har harakat bitta `Event` qatori: qidiruv (so'z + natijalar soni), kartochka ochilishi, telefon/Telegram bosilishi, aksiyalar ko'rilishi; IP, cookie, id saqlanmaydi. Hisobot SQL guruhlash (`TruncDay/Week/Month` + `Count(filter=...)`) bilan: muvaffaqiyatli qidiruv %, qidiruv → kartochka %, kartochka → aloqa % (TZ KPI).
- **Nega:** Voronka har qadamda qancha odam "tushib qolishini" ko'rsatadi — masalan, ko'p qidiruv, kam kartochka bo'lsa qidiruv yomon ishlayapti. Shaxsiy ma'lumot saqlamasak, uni sizdirib ham qo'ymaymiz. TZ 8: sayt ko'rishlari markazga kelganlar soni emas.
- **Muqobil:** Google Analytics (cookie, ma'lumot boshqa kompaniyaga ketadi, "qidiruv topdimi" ni bilmaydi); server loglari (tel: bosilishini ko'rmaydi).
- **Tekshiruv savoli:** Nega qidiruvni har harf bosilganda emas, yozish to'xtagach 1 soniyadan keyin va bir xil so'zni bir marta sanaymiz?
- **Holat:** needs review

## 2026-12-18 — Admin kirishi: httpOnly sessiya cookie + CSRF + TOTP (localStorage'dagi JWT emas)
- **Faza / stage:** 4 / Stage 10 (admin panel rejasi)
- **Qaror / vaziyat:** Admin ilova (`admin/`) Django ga o'z origin'i orqali (Next.js rewrite) murojaat qiladi. Django `sessionid` cookie'si `HttpOnly` — JavaScript uni o'qiy olmaydi. Har o'zgartiruvchi so'rov `X-CSRFToken` sarlavhasi bilan. Paroldan keyin TOTP kodi (django-otp): ilovadagi 6 raqam har 30 soniyada o'zgaradi.
- **Nega:** localStorage'dagi tokenni sahifadagi har qanday skript (masalan, XSS orqali) o'g'irlay oladi; httpOnly cookie'ni — yo'q. Cookie avtomatik yuborilgani uchun esa CSRF himoyasi kerak. TOTP — parol o'g'irlansa ham telefon bo'lmasa kirib bo'lmaydi (TZ 7).
- **Muqobil:** JWT + localStorage (oddiy, lekin XSS da token yo'qoladi); SMS kod (pullik, SIM almashtirish hujumi).
- **Tekshiruv savoli:** Sessiya cookie httpOnly bo'lsa ham nega baribir CSRF token kerak — hujumchi cookie'ni o'qiy olmasa, qanday qilib bizning nomimizdan so'rov yuboradi?
- **Holat:** needs review

## 2026-12-18 — Dizayn tokenlari qatlamlari, color-mix va kontrastni test bilan tekshirish
- **Faza / stage:** 4 / Stage 11
- **Qaror / vaziyat:** Admin brend tokenlarini saytdan aynan nusxa qiladi (test solishtiradi), ustiga faqat zichlik va `color-mix()` bilan aralashtirilgan ranglar qo'shiladi. Kontrast WCAG formulasi bilan CSS qiymatlaridan testda hisoblanadi (yorug' va qorong'i).
- **Nega:** Bitta manba — ikki palitra ajralib ketmaydi. `color-mix` yangi rangni brenddan yasaydi, shuning uchun qorong'i rejimga o'zi moslashadi. Kontrastni ko'z bilan emas, raqam bilan tekshirish — keyin rang o'zgarsa test yiqiladi.
- **Muqobil:** tayyor UI kutubxona (MUI, shadcn) — boshqa vizual til; qo'lda alohida admin palitrasi.
- **Tekshiruv savoli:** Nega jadval qatoriga sichqoncha bilan 36 px, sensorli ekranda esa 44 px balandlik berdik — buni CSS qanday biladi?
- **Holat:** needs review

## 2026-12-18 — Ruxsat faqat backendda: rol × endpoint jadvali, har amalga o'z ruxsati, audit bitta tranzaksiyada
- **Faza / stage:** 4 / Stage 12
- **Qaror / vaziyat:** `/api/admin/` har so'rovda 3 narsani tekshiradi: (1) sessiya cookie (Basic auth emas), (2) parol VA 2FA kodi shu sessiyada o'tgan (`is_verified()`), (3) rol ruxsati (`accounts/roles.py`). Qo'shimcha amallar (tasdiqlash, rad etish, rasm yuklash) o'z ruxsatini nomlaydi. Har o'zgarish `audit.record()` orqali o'zgarish bilan bitta tranzaksiyada yoziladi (eski → yangi).
- **Nega:** Frontend menyuni yashirsa ham, kimdir so'rovni qo'lda yuborishi mumkin — himoya faqat serverda. DRF har POST uchun `add_*` so'raydi; "tasdiqlash" aslida `change` — buni rol testlari topdi. Bitta tranzaksiya: o'zgarish bo'lib, audit yozilmay qolishi (yoki aksincha) mumkin emas.
- **Muqobil:** JWT token localStorage'da (XSS bo'lsa o'g'irlanadi; topshiriq taqiqlaydi); auditni signal bilan yozish (kim o'zgartirgani signalga yetib bormaydi).
- **Tekshiruv savoli:** Nega parol to'g'ri bo'lsa ham, 2FA ulangan foydalanuvchi uchun `auth/otp/setup` 409 qaytaradi — bu qaysi hujumni to'xtatadi?
- **Holat:** needs review

## 2026-12-18 — Proxy ortida CSRF (Origin), sahifalar brauzerda yuklanadi, "o'zgarishsiz saqlash" testi
- **Faza / stage:** 4 / Stage 13a
- **Qaror / vaziyat:** Admin sahifalari ma'lumotni brauzerda (client component) `/api/admin/...` orqali oladi: sessiya cookie httpOnly (JavaScript ko'rmaydi), faqat `csrftoken` cookie o'qilib `X-CSRFToken` sarlavhasida qaytariladi. Next proxy brauzerning `Origin` sarlavhasini o'zgartirmaydi, shuning uchun Django `CSRF_TRUSTED_ORIGINS` da panel manzili bo'lishi shart. Formadagi sana faqat foydalanuvchi uni o'zgartirganda yuboriladi.
- **Nega:** CSRF himoyasi "so'rov qaysi saytdan keldi?" deb `Origin` ni tekshiradi — proxy orqali kelgan so'rov boshqa portdan keladi va rad etiladi (curl bilan sinaganda `Origin` yo'q edi, xato ko'rinmadi). `datetime-local` soniyani tashlaydi: o'zgarishsiz saqlash 23:59:59 ni 23:59:00 qilardi va auditga "o'zgarish" yozardi.
- **Muqobil:** server component'lar Django'ga cookie'ni uzatib so'rashi (sessiya ikki joyda); token localStorage'da (taqiqlangan); CSRF'ni o'chirish (hech qachon).
- **Tekshiruv savoli:** Begona sayt (evil.example) brauzeringizda ochiq turganda panelga POST yubora oladimi? Qaysi ikki narsa uni to'xtatadi?
- **Holat:** needs review

## 2026-12-18 — Grafik: bitta o'lchov = bitta grafik, bo'sh kun = 0, jadval ko'rinishi
- **Faza / stage:** 4 / Stage 13b
- **Qaror / vaziyat:** Analitikada har o'lchov (qidiruv, ko'rish, aloqa) alohida ustunli grafik, ikki o'qli grafik yo'q. Backend faqat hodisa bo'lgan kunlarni qaytaradi; `lib/series.ts` qolgan kunlarni Toshkent vaqti bo'yicha 0 bilan to'ldiradi. Har grafikda "Jadval ko'rinishi" tugmasi bor, tooltip klaviatura fokusida ham chiqadi. Grafik kutubxonasiz, SVG bilan yozildi.
- **Nega:** Ikki o'q (masalan, qidiruv 500 va aloqa 5) bir-birini "teng" ko'rsatib aldaydi. 0 to'ldirilmasa, sokin kun grafikda umuman ko'rinmaydi va trend noto'g'ri o'qiladi. Jadval — ko'zi ojiz yoki ekran o'quvchi bilan ishlovchi uchun grafikning o'rnini bosadi. Kutubxona 3 xil oddiy grafik uchun ortiqcha bog'liqlik bo'lardi.
- **Muqobil:** Recharts/Chart.js (tez, lekin yangi bog'liqlik va qorong'i rejim/tokenlarni qayta sozlash); bitta grafikda ikki o'q.
- **Tekshiruv savoli:** Agar backend faqat `[{bucket: "2026-12-18", views: 1}]` qaytarsa va biz 14 kunlik grafikni 0 bilan to'ldirmasak, grafik qanday ko'rinardi va menejer nimani noto'g'ri tushunishi mumkin?
- **Javob (2026-12-18):** "menejerga shubha uyg'otadi, qolganlarini qo'lda o'chirib tashlagan deb o'ylaydi" — asosiy fikr to'g'ri: yo'q kunlar ma'lumot yo'qolgandek ko'rinadi. Qo'shimcha: o'q faqat hodisa bo'lgan kunlarni ko'rsatadi, sokin kunlar umuman yo'qoladi va trend (o'sish/tushish) noto'g'ri o'qiladi.
- **Holat:** understood

## 2026-12-19 — Django /admin/ ham 2FA so'rashi kerak: OTPAdminSite
- **Faza / stage:** 4 / kamchiliklarni tuzatish
- **Qaror / vaziyat:** Panelga 2FA qo'yilgan edi, lekin Django `/admin/` kontent-menejerni faqat parol bilan kiritardi — ikkinchi eshik ochiq qolgan edi. `/admin/` django-otp `OTPAdminSite` ga o'tkazildi: superadmin kod bilan kiradi, kontent-menejer va analitik umuman kirmaydi, ijarachi o'z kabinetiga kiradi.
- **Nega:** Himoya eng zaif eshik darajasida bo'ladi. Bitta joyda 2FA bo'lib, boshqasida bo'lmasa, hujumchi o'g'irlangan parol bilan ikkinchisidan kiradi.
- **Muqobil:** `/admin/` ni butunlay o'chirish (ijarachi kabineti hali unda ishlaydi).
- **Tekshiruv savoli:** Nega faqat panelga 2FA qo'yish yetarli emas edi?
- **Holat:** needs review

## 2026-12-19 — Import: avval tekshiruv, keyin "hammasi yoki hech biri" (tranzaksiya)
- **Faza / stage:** 4 / kamchiliklarni tuzatish
- **Qaror / vaziyat:** CSV/Excel import ikki qadam: "Tekshirish" hech narsa saqlamaydi va har qatorga natija beradi; "Saqlash" hamma qatorni bitta `transaction.atomic` ichida saqlaydi, har biri auditga yoziladi. Bitta qatorda xato bo'lsa, hech biri saqlanmaydi. Har qator formadagi `StoreSerializer` orqali tekshiriladi.
- **Nega:** Yarim saqlangan ro'yxat saytga chiqib qoladi va qaysi qator tushib qolganini topish qiyin. Bir xil serializer — forma va import bir xil qoidaga bo'ysunadi.
- **Muqobil:** Yaxshi qatorlarni saqlab, yomonlarini ro'yxat qilish (qulayroq, lekin chalkash holat qoldiradi).
- **Tekshiruv savoli:** `transaction.atomic` ichida 3-qatorda xato chiqsa, 1- va 2-qator bazada qoladimi? Nega?
- **Holat:** needs review

## 2026-12-19 — .xlsx = zip ichidagi XML; yangi kutubxona o'rniga standart kutubxona
- **Faza / stage:** 4 / kamchiliklarni tuzatish
- **Qaror / vaziyat:** Internet yo'qligi sababli `openpyxl` o'rnatilmadi. .xlsx fayl aslida zip arxiv: ichida `sharedStrings.xml` (matnlar) va `sheet1.xml` (kataklar) bor. Uni `zipfile` va loyihada bor `defusedxml` bilan o'qidim; ochilgan hajmga 20 MB chegara qo'ydim (zip-bomba).
- **Nega:** Kerakli ish kichik (birinchi varaqning matni). `defusedxml` XML-bomba va tashqi entity hujumlarini to'xtatadi. Yangi bog'liqlik = yangi xavf va yangilash ishi.
- **Muqobil:** openpyxl — sanalar, formulalar, bir nechta varaq kerak bo'lsa unga o'tamiz.
- **Tekshiruv savoli:** Nega oddiy `xml.etree` emas, `defusedxml` ishlatildi?
- **Holat:** needs review

## 2026-12-19 — Strukturalangan ma'lumot (JSON-LD) va `<script>` ichidagi xavf
- **Faza / stage:** 4 / kamchiliklarni tuzatish
- **Qaror / vaziyat:** Bosh sahifaga `ShoppingCenter`, do'kon sahifasiga `Store` (schema.org) qo'shildi. JSON ichidagi `<` `\u003c` ga almashtiriladi. Ish vaqti (openingHours) qo'shilmadi, chunki u erkin matn.
- **Nega:** Google qidiruvda manzil, telefon, rasmni chiroyli ko'rsatishi uchun. Escape qilinmasa, do'kon tavsifidagi `</script>` matni tegni yopib, sahifaga skript qo'shishi mumkin (XSS).
- **Muqobil:** Microdata (HTML atributlari) — JSON-LD ni Google tavsiya qiladi va sahifa markup'ini buzmaydi.
- **Tekshiruv savoli:** Nega "10:00–22:00" matnini "Mo-Su 10:00-22:00" ga o'zimiz aylantirmadik?
- **Holat:** needs review

## 2026-12-19 — Login xatosini aniq aytish va "user enumeration" xavfi
- **Faza / stage:** 4 / 1.7.1
- **Qaror / vaziyat:** Dasturchi talabi bilan login endi sababni aytadi: "login topilmadi", "parol noto'g'ri", "akkaunt bloklangan", "baza ishlamayapti", "server javob bermayapti". Backend sabab kodini yuboradi, panel uni tanlangan tilda matnga aylantiradi. Server xatosi (5xx) endi hech qachon "parol noto'g'ri" bo'lib ko'rinmaydi.
- **Nega:** Foydalanuvchi nima qilishni biladi (loginni tekshirish, parolni qayta kiritish yoki adminga yozish). Avval baza o'chsa ham "parol noto'g'ri" chiqar edi — bu noto'g'ri yo'naltirardi.
- **Muqobil va xavf:** "Login yoki parol noto'g'ri" degan bitta javob — hujumchi qaysi login mavjudligini bila olmaydi (user enumeration). Endi bila oladi; bizda IP bo'yicha 15 daqiqada 10 urinish chegarasi va 2FA bor. O'rta yo'l: login/parolni bitta javob, baza/serverni alohida.
- **Tekshiruv savoli:** Nega "akkaunt bloklangan" xabari faqat parol to'g'ri bo'lgandagina chiqadi?
- **Holat:** needs review

## 2026-12-19 — Root layout brauzerda qayta chizilishi va React 19 dagi `<script>`
- **Faza / stage:** 4 / 1.7.1
- **Qaror / vaziyat:** Til almashtirish `next/link` bilan `[lang]` root layout'ni brauzerda qayta chizardi; React 19 brauzerda yaratilgan `<script>` ni ishga tushirmaydi va ogohlantiradi. `next/script beforeInteractive` ham yolg'iz yetmadi (Next 16 uni baribir React `<script>` qilib chizadi). Til tugmasi oddiy `<a>` ga o'tkazildi — to'liq sahifa yuklanadi.
- **Nega:** Server yangi HTML beradi, skript oddiy HTML kabi ishlaydi, React uni qayta yaratmaydi.
- **Muqobil:** `<html>` ni statik `app/layout.tsx` ga ko'chirish (lekin u `lang` atributini bilmaydi).
- **Tekshiruv savoli:** Nega `/uz/stores` → `/uz/promotions` o'tishida bu xato chiqmaydi, `/uz` → `/ru` da esa chiqardi?
- **Holat:** needs review

## 2026-12-19 — Parol xatolari: matn emas, kod qaytarish (i18n)
- **Faza / stage:** 4 / 1.8.0
- **Qaror / vaziyat:** Django parol validatori inglizcha matn qaytarardi ("This password is too common."). Django'ning `uz` tarjimasida bu matn yo'q (konteynerda gettext bilan tekshirildi). Endi API kod qaytaradi (`password_too_short:8`, `password_too_common` ...), panel uni uz/ru matnga aylantiradi (`admin/lib/passwordErrors.ts`).
- **Nega:** Panel tili URL da (`/uz`, `/ru`), API esa tilni bilmaydi. Kod — tilga bog'liq emas; tarjima bitta joyda (messages/*.json) turadi. Login xatolari va do'kon importi ham shu usulda.
- **Muqobil:** Django `LocaleMiddleware` + o'zimizning `.po` fayl — ikkinchi tarjima tizimi paydo bo'ladi va har so'rovda til yuborish kerak bo'ladi.
- **Tekshiruv savoli:** Yangi validator (masalan "katta harf bo'lsin") qo'shsak, qaysi ikki joyni o'zgartirish kerak?
- **Holat:** needs review

## 2026-12-19 — DEMO belgisi: tahrirlab bo'lmaydigan `is_demo` maydon
- **Faza / stage:** 4 / 1.8.0
- **Qaror / vaziyat:** Store, Promotion, MallInfo ga `is_demo = BooleanField(editable=False)` qo'shildi. Uni faqat `manage.py seed_demo` `True` qiladi; API da read-only. Panel ro'yxat, forma, kontent sahifasi va topbar da "DEMO" belgisini ko'rsatadi.
- **Nega:** Belgi "bu yozuv o'ylab topilgan" degani. Xodim uni o'chira olsa, belgi ma'nosini yo'qotadi. Tahrirlangan demo yozuv ham demo bo'lib qoladi.
- **Muqobil:** Nom yoki telefon shabloni bo'yicha taxmin qilish (haqiqiy do'konni ham belgilab qo'yishi mumkin); umumiy "demo rejim" sozlamasi (haqiqiy va demo yozuvlarni ajrata olmaydi).
- **Tekshiruv savoli:** Nega `is_demo` ni serializer'da `read_only` qilish yetarli emas va modelda ham `editable=False` qo'ydik?
- **Holat:** needs review

## 2026-12-19 — Lighthouse'ni dev server'da emas, production build'da o'lchash
- **Faza / stage:** 4 / 1.8.0
- **Qaror / vaziyat:** `docker compose` dagi frontend `npm run dev` (dev rejim) da ishlaydi. Lighthouse uchun Dockerfile'ning `prod` bosqichidan alohida image qurildi va o'sha tarmoqda ishga tushirildi; Lighthouse + Chromium vaqtinchalik konteynerda ishladi.
- **Nega:** Dev rejim kodni siqmaydi, har so'rovda kompilyatsiya qiladi — ball haqiqiydan ancha past chiqadi va hech narsani anglatmaydi.
- **Muqobil:** Deploydan keyin jonli URL da o'lchash (eng to'g'ri, chunki haqiqiy tarmoq va CDN bo'ladi) — bu TODOS da qoldi.
- **Tekshiruv savoli:** Nega bir sahifani bir marta emas, 3 marta o'lchab, medianani olamiz?
- **Holat:** needs review

## 2026-12-19 — Freymvork qo'shgan "yashirin" kirish yo'li: DRF Basic auth
- **Faza / stage:** 4 → 5 (deployga tayyorlik tekshiruvi)
- **Qaror / vaziyat:** Mustaqil ko'rik topdi va men tasdiqladim: `REST_FRAMEWORK` da `DEFAULT_AUTHENTICATION_CLASSES` berilmagan, DRF esa standart holatda Session + **Basic** autentifikatsiyani yoqadi. `/api/stores` ga `Authorization: Basic login:parol` yuborib parolni taxmin qilish mumkin: 140 urinishda birorta 429 yo'q.
- **Nega xavfli:** Login sahifasidagi limit (15 daqiqada 10) faqat `/api/admin/auth/login` ni kuzatadi. Throttle autentifikatsiyadan keyin ishlaydi, noto'g'ri parol esa undan oldin rad etiladi — shuning uchun hisoblanmaydi. Ijarachilar `/admin/` ga faqat parol bilan kiradi.
- **Tuzatish (hali qilinmagan):** `DEFAULT_AUTHENTICATION_CLASSES = [SessionAuthentication]` va Basic header 401/403 qaytarishini tekshiruvchi test.
- **Tekshiruv savoli:** Nega rate limit'ni "login sahifasiga" emas, "parol tekshiriladigan har bir joyga" qo'yish kerak?
- **Holat:** needs review

## 2026-12-20 — Rate limit hisoblagichi qayerda turishi kerak (LocMem → DatabaseCache)
- **Faza / stage:** 4 / 1.9.0
- **Qaror / vaziyat:** Login limiti hisoblagichi `LocMemCache` da edi — har gunicorn worker'ning o'z xotirasi. 2 worker = 10 emas, ~20 urinish; qayta ishga tushsa hisob nolga tushadi. Endi `DatabaseCache` (`cache_table` jadvali, migratsiya yaratadi).
- **Nega:** Bazani hamma worker ko'radi va u qayta ishga tushishdan keyin ham saqlanadi. Redis kerak emas (yangi servis, pul).
- **Muqobil:** Redis — ko'p mashina va katta trafikda. Login bo'yicha hisob (per-username) — rad etildi: boshqalar xodimni ataylab bloklab qo'yishi mumkin.
- **Tekshiruv savoli:** Nega "bitta process ichida" yozilgan test LocMemCache bilan ham o'tib ketardi?
- **Holat:** needs review

## 2026-12-20 — HSTS: nega bir soatdan boshlaymiz
- **Faza / stage:** 4 / 1.9.0
- **Qaror / vaziyat:** `Strict-Transport-Security: max-age=3600` (env `HSTS_SECONDS`). Brauzer shu vaqt davomida saytga faqat https bilan kiradi. Deploydan keyin hammasi https da ishlasa — 1 yil.
- **Nega:** HSTS'ni brauzer eslab qoladi va uni tezda qaytarib bo'lmaydi. Xato bo'lsa (masalan, bir subdomen https siz), katta qiymat foydalanuvchilarni uzoq vaqt to'sib qo'yadi.
- **Muqobil:** Darhol 1 yil + includeSubDomains + preload — domen bizniki ekani ham hali noma'lum (#15).
- **Tekshiruv savoli:** `HSTS_SECONDS=0` qo'ysak, oldin saytga kirgan brauzerlarda nima bo'ladi?
- **Holat:** needs review

## 2026-12-20 — Content Security Policy'ning "xavfsiz qismi"
- **Faza / stage:** 4 / 1.9.0
- **Qaror / vaziyat:** CSP'da faqat `object-src 'none'; base-uri 'self'; form-action 'self'` (+ panelda `frame-ancestors 'none'`). `script-src` qo'yilmadi.
- **Nega:** Next.js sahifaga inline skriptlar qo'yadi; `script-src` ularni nonce'siz bloklaydi va sayt buziladi. Qo'yilgan qismlar hech narsani buzmaydi, lekin plugin, begona `<base>` va begona forma manzilini yopadi. Ommaviy saytda framing ochiq qoldi — u Telegram Mini App sifatida ham ishlaydi.
- **Muqobil:** To'liq CSP nonce bilan (Next.js middleware har so'rovga nonce beradi) — kattaroq ish.
- **Tekshiruv savoli:** Nega admin panelga `frame-ancestors 'none'` qo'ydik-u, ommaviy saytga qo'ymadik?
- **Holat:** needs review

## 2026-12-21 — Productionda birinchi superadmin va rollar
- **Faza / stage:** 5
- **Qaror / vaziyat:** Rollar kodda (`roles.py`), har `migrate` dan keyin o'zi yangilanadi. Birinchi superadmin bir marta `railway ssh` → `createsuperuser`; qolgan xodimlar panel orqali. `migrate` Railway pre-deploy command'da.
- **Nega:** Kodda turgan ruxsatlar test qilinadi va har deployda bir xil bo'ladi; qo'lda belgilangan ruxsat esdan chiqadi. Parol terminalda teriladi va hech qayerda (env, git, log) qolmaydi.
- **Muqobil:** `DJANGO_SUPERUSER_PASSWORD` o'zgaruvchisi bilan `createsuperuser --noinput` — parol dashboard'da qoladi; ruxsatlarni `/admin/` da qo'lda berish — keyingi deployda o'chadi.
- **Tekshiruv savoli:** Nega `railway run python manage.py createsuperuser` serverdagi konteynerda emas, kompyuteringizda ishlaydi va bu nimaga ta'sir qiladi?
- **Holat:** needs review — javob (2026-12-21): "lokalda, faqat mening kompyuterimda". Yarmi to'g'ri: buyruq lokalda ishlaydi, lekin Railway'ning `DATABASE_URL` i bilan, shuning uchun yozuv production bazasiga tushadi; ta'siri — kompyuterda Python/paketlar kerak.

## 2026-12-21 — Fayllar Railway diskida: volume va `RAILWAY_RUN_UID=0`
- **Faza / stage:** 5
- **Qaror / vaziyat:** Dasturchi qarori: fayllar hozircha Railway volume'da. Django `/media/` ni o'zi beradi (`SERVE_MEDIA=true`). Railway diski `root` nomidan ulanadi, image esa `appuser` bilan ishlaydi → `RAILWAY_RUN_UID=0`.
- **Nega:** Yangi servis va paket kerak emas; kichik demo uchun yetarli. Konteyner fayl tizimi har deployda yangidan quriladi, shuning uchun disk alohida bo'lishi shart.
- **Muqobil:** Cloudflare R2 (S3-mos saqlash) — kattalashganda; serverni ko'chirganda fayllar `/app/media` dan arxiv qilib olinadi.
- **Tekshiruv savoli:** Volume ulanmagan bo'lsa, panelda yuklangan rasm keyingi deploydan keyin nima bo'ladi va nega?
- **Holat:** needs review

## 2026-12-22 — Mini App manzili va yo'naltirish (origin)
- **Faza / stage:** 5
- **Qaror / vaziyat:** Mini App manzili `https://www.mallportal.uz` (yo'naltirishsiz yakuniy manzil). `mallportal.uz` 308 bilan `www` ga yo'naltiradi.
- **Nega:** Telegram Bot API 10.2: Mini App metodlari asl Mini App domenidan boshqa origin'da ishlamaydi. Yo'naltirishdan keyin sahifa origin'i boshqa bo'lib qoladi. Bitta, yakuniy manzil bu xavfni yo'qotadi va bitta ortiqcha so'rovni ham.
- **Muqobil:** Vercel'da asosiy domenni `mallportal.uz` qilib, `www` ni unga yo'naltirish — unda SITE_URL `https://mallportal.uz` bo'ladi. Muhimi: SITE_URL = yo'naltirilmaydigan manzil.
- **Tekshiruv savoli:** Origin nima (sxema + domen + port) va nega `https://mallportal.uz` bilan `https://www.mallportal.uz` ikki xil origin?
- **Holat:** needs review

## 2026-12-22 — Proxy orqali fayl yuklash: eng kichik chegara yutadi
- **Faza / stage:** 5 / 1.9.1
- **Qaror / vaziyat:** Rasm chegarasi 5 MB → 4 MB; panel faylni yuborishdan oldin hajmini tekshiradi. O'lchov: Vercel ~4.4 MB dan katta so'rovni Django'ga yetkazmaydi (502), Railway esa 4.7 MB ni qabul qiladi.
- **Nega:** So'rov bir necha qatlamdan o'tadi (brauzer → Vercel → Railway → Django). Haqiqiy chegara — eng kichigi. Server "5 MB" desa-yu, proxy 4.4 MB da uzsa, foydalanuvchi tushunarsiz "server xatosi" ko'radi.
- **Muqobil:** Brauzerdan to'g'ridan-to'g'ri backend'ga yuklash (CORS, cookie va CSRF murakkablashadi) yoki rasmni brauzerda siqish (kodi ko'proq). Hozircha chegarani tushirish eng sodda va aniq.
- **Tekshiruv savoli:** Nega 4.4 MB lik fayl lokalda yuklandi-yu, productionda yuklanmadi?
- **Holat:** understood — javob (2026-12-22): productionda Vercel to'xtatadi, lokalda u yo'q. Tuzatish: 100 MB lokalda ham o'tmaydi, Django chegarasi (4 MB) rad etadi.

## 2026-12-22 — Teg push qilish `main` ni push qilish emas; `/health` versiyasi kodni isbotlamaydi
- **Faza / stage:** 5 / 1.9.1
- **Qaror / vaziyat:** GitHub'ga `v1.9.1` tegi bordi, `main` esa bormadi. `/health` 1.9.1 ko'rsatdi, lekin jonli panelda eski matn ("5 MB gacha") turibdi.
- **Nega:** Teg — bitta commitga qo'yilgan belgi, branch esa alohida suriladi. `/health` versiyani `APP_VERSION` o'zgaruvchisidan oladi, uni qo'lda yozganmiz.
- **Muqobil:** Versiyani `VERSION` faylidan o'qish — unda raqam doim kod bilan birga o'zgaradi.
- **Tekshiruv savoli:** `/health` "1.9.1" desa ham, serverda eski kod turishi qanday mumkin?
- **Holat:** needs review

## 2026-12-22 — Mini App'da parolsiz kirish: `initData` imzosi
- **Faza / stage:** 5 / 1.10.0
- **Qaror / vaziyat:** Ijarachi kabineti Mini App'ga ko'chdi. Login va parol yo'q: har so'rovda Telegram imzolagan `initData` yuboriladi, Django imzoni bot tokeni bilan tekshiradi, keyin Telegram ID do'konga bog'langanini qaraydi.
- **Nega:** Telegram odamni allaqachon tanigan. Imzoni faqat bot tokenini bilgan tomon yasay oladi, shuning uchun brauzerdagi odam ID ni o'zgartirsa, imzo mos kelmaydi. Parol bo'lmasa, uni o'g'irlab ham, unutib ham bo'lmaydi.
- **Muqobil:** Login + parol (yana bitta sir) yoki `initData` ni o'z tokenimizga almashtirish (tokenni saqlash va bekor qilish kerak). Bizda ijarachi uzilsa, keyingi so'rovdayoq kirish yopiladi.
- **Tekshiruv savoli:** Ijarachi brauzerda so'rovdagi Telegram ID ni boshqa ijarachinikiga almashtirsa, nima bo'ladi va nega?
- **Holat:** needs review

## 2026-12-22 — Konteyner diski vaqtinchalik, volume doimiy
- **Faza / stage:** 5 / 1.11.0
- **Qaror / vaziyat:** Aksiya rasmining yo'li bazada bor, fayl esa serverda yo'q (404). Baza (Neon) va fayllar (Railway diski) alohida joyda saqlanadi.
- **Nega:** Har deployda Railway yangi konteyner yaratadi, eski konteyner ichidagi fayllar u bilan birga o'chadi. `MEDIA_ROOT=/app/media` faqat papka nomini aytadi, uni doimiy qilmaydi; doimiy qiladigan narsa — shu yo'lga ulangan volume.
- **Muqobil:** Object storage (Cloudflare R2, S3): fayllar serverdan butunlay tashqarida, bir nechta server ishlatsa ham bo'ladi, lekin yana bitta xizmat va kalitlar kerak.
- **Tekshiruv savoli:** Nega redeploydan keyin aksiya matni joyida qoldi-yu, rasmi yo'qoldi?
- **Holat:** needs review (2026-12-23, portfolio javobi: rasm vaqtinchalik xotirada edi, doimiy disk ulandi — to'g'ri; matn nega qolgani, ya'ni baza alohida turishi aytilmadi)

## 2026-12-22 — Polling va sessiya muddati
- **Faza / stage:** 5 / 1.11.0
- **Qaror / vaziyat:** Panel har 30 soniyada "nechta ariza kutyapti?" deb so'raydi (polling). Bu so'rov 8 soatlik sessiyani uzaytirmaydi.
- **Nega:** Polling oddiy HTTP, yangi xizmat kerak emas. Lekin u harakat deb hisoblansa, ochiq qoldirilgan panel hech qachon chiqib ketmasdi va kompyuterga kelgan har kim undan foydalana olardi.
- **Muqobil:** WebSocket — xabar darhol keladi, lekin alohida server sozlamasi kerak; bir necha xodim uchun ortiqcha.
- **Tekshiruv savoli:** Agar polling sessiyani uzaytirsa, qanday xavf paydo bo'ladi?
- **Holat:** needs review

## 2026-12-22 — "Bajarish kerak" va "bilib qo'yish kerak" — ikki xil bildirishnoma
- **Faza / stage:** 5 / 1.12.0
- **Qaror / vaziyat:** Tasdiq kutayotgan arizalar va narx o'zgarishlari alohida sanaladi. Narx uchun har xodimning "qayergacha ko'rgani" bazada saqlanadi (`NewsSeen`).
- **Nega:** Ariza tasdiqlansa yoki rad etilsa, sondan o'zi chiqadi. Narx esa allaqachon kuchga kirgan, uni hech kim "yopmaydi", shuning uchun ko'rilganini alohida belgilash kerak.
- **Muqobil:** Belgini brauzerda (`localStorage`) saqlash — oson, lekin boshqa kompyuterda xabar qaytadan chiqadi.
- **Tekshiruv savoli:** Bir xodim narxlarni ko'rib chiqsa, nega boshqa xodimda xabar turaveradi?
- **Holat:** needs review (2026-12-22 javob: «boshqa xodim tasdiqlashi kerak, rad etilsa egasi sababini bilishi kerak» — bu tasdiq kutadigan arizaga to'g'ri, narxga emas: narx tasdiqlanmaydi, har xodimning o'z `NewsSeen` yozuvi bor)

## 2026-12-22 — Tashqi xizmatga murojaat: avval saqla, keyin yubor
- **Faza / stage:** 5 / 1.13.0
- **Qaror / vaziyat:** Xodim qaror qilgach, bot do'kon egasiga yozadi. Xabar faqat qaror bazaga saqlangandan keyin (`transaction.on_commit`) va alohida thread'da ketadi.
- **Nega:** Telegram sekin yoki ishlamay qolishi mumkin. Xabar oldin ketsa-yu, saqlash xato bersa, egasi yolg'on "tasdiqlandi" xabarini oladi. Xodim ham Telegram'ni kutib o'tirmaydi.
- **Muqobil:** Celery kabi navbat: yuborilmagan xabarni qayta urinadi, lekin alohida worker va broker (Redis) kerak. Bizda yuborilmagan xabar faqat logga yoziladi.
- **Tekshiruv savoli:** Agar xabar baza saqlanishidan oldin yuborilsa, qanday xato yuz berishi mumkin?
- **Holat:** needs review

## 2026-12-22 — CI: deploydan oldingi darvoza
- **Faza / stage:** 5 / CI
- **Qaror / vaziyat:** Har push'da GitHub Actions testlarni toza kompyuterda ishlatadi. Railway va Vercel shu natijani kutadi.
- **Nega:** "Menda ishlayapti" yetarli emas: kompyuterda eski fayl yoki sozlama qolgan bo'lishi mumkin. CI har safar noldan boshlaydi va testni ishlatishni unutib bo'lmaydi.
- **Muqobil:** Git hook (`pre-push`) — faqat bitta kompyuterda ishlaydi va uni chetlab o'tish mumkin.
- **Tekshiruv savoli:** CI fayli repoda bor, lekin Railway'da "Wait for CI" yoqilmagan. Test yiqilsa, deploy ketadimi?
- **Javob (2026-12-23):** Qaysi himoya qaysi qismga tegishli ekani to'g'ri aytildi; "test yiqilsa nima bo'ladi" qismiga javob berilmadi, backend xosti Render deb adashtirildi (aslida Railway).
- **Holat:** needs review

## 2026-12-22 — Rollback kodni qaytaradi, bazani emas
- **Faza / stage:** 5 / rollback
- **Qaror / vaziyat:** Buzuq relizda Railway va Vercel'da oldingi deployga qaytamiz, migratsiyani esa qaytarmaymiz.
- **Nega:** Yangi jadval eski kodga xalaqit bermaydi. Migratsiyani orqaga qaytarish esa jadvalni ichidagi ma'lumot bilan o'chiradi.
- **Muqobil:** Bazani Neon tarixidan tiklash — faqat ma'lumot buzilganda, chunki undan keyingi yozuvlar ham yo'qoladi.
- **Tekshiruv savoli:** Nega productionda `migrate bot zero` xavfli?
- **Holat:** needs review

## 2026-12-23 — Har kadrda bajariladigan ish
- **Faza / stage:** 5 / 3D tezligi
- **Qaror / vaziyat:** Qimirlamaydigan 700 ga yaqin buyum (deraza, daraxt, chiroq) joyi endi bir marta hisoblanadi, har kadrda emas.
- **Nega:** Ekran sekundiga 60 marta chizilsa, bir kadrga ~16 ms bor. Shu vaqtda behuda hisob qilinsa, sahifa bosishga javob bermay qoladi.
- **Muqobil:** Sifatni pasaytirish — rasm yomonlashadi, behuda hisob esa qoladi.
- **Tekshiruv savoli:** Yuruvchi odamlar va mashinalar nega hali ham har kadrda hisoblanadi?
- **Holat:** needs review

## 2026-12-23 — Rate limit kimni sanaydi?
- **Faza / stage:** 5 / audit
- **Qaror / vaziyat:** Railway'da cheklov endi `X-Real-IP` headeridagi manzil bo'yicha sanaydi.
- **Nega:** Server oldida proxy turadi. Proxy manzilini sanasak, har so'rov boshqa "odam" bo'lib ko'rinishi mumkin va limit hech qachon to'lmaydi. Testlarda proxy yo'q, shuning uchun xato faqat jonli saytda ko'rindi.
- **Muqobil:** `X-Forwarded-For` ro'yxatidan N-manzilni olish — proxylar soni o'zgarsa, buziladi.
- **Tekshiruv savoli:** Nega `X-Real-IP` ga Railway'da ishonamiz, o'z kompyuterimizda esa yo'q?
- **Holat:** needs review

## 2026-12-23 — Server serverga o'zini qanday tanitadi?
- **Faza / stage:** 5 / xavfsizlik
- **Qaror / vaziyat:** Panel serveri mijoz manzilini maxfiy kalit bilan yuboradi. Django kalit to'g'ri bo'lsagina ishonadi.
- **Nega:** Headerni har kim yoza oladi. Kalitsiz ishonsak, hujumchi har safar yangi manzil yozib, limitni aylanib o'tadi.
- **Muqobil:** Login nomi bo'yicha sanash — loginni bilgan begona odam o'sha xodimni bloklab qo'yishi mumkin.
- **Tekshiruv savoli:** Kalit nega `NEXT_PUBLIC_` bilan boshlanmasligi kerak?
- **Holat:** needs review

## 2026-12-24 — Bitta domen, uch xil server: subdomenlar
- **Faza / stage:** 6 / dasturchi o'zi qo'shgan bilim
- **Qaror / vaziyat:** Dasturchi `mallportal.uz` ni ahost'dan sotib olgan. `www` va `admin` Vercel'ga, `api` Railway'ga ulangan.
- **Nega:** DNS'dagi CNAME yozuvi har subdomenni o'z serveriga yo'naltiradi. Shu sabab bitta domen ostida uchta alohida xizmat ishlaydi.
- **Muqobil:** Vercel va Railway bergan tayyor manzillar — bepul, lekin esda qolmaydi va xizmat almashsa, manzil ham o'zgaradi.
- **Tekshiruv savoli:** Backend Railway'dan boshqa serverga ko'chsa, `api.mallportal.uz` manzili o'zgaradimi? Nimani o'zgartirish kerak?
- **Javob (2026-12-24):** "Manzil o'zgarmaydi, chunki domen meniki, Railway'niki emas. aHOST'dagi DNS yozuvini yangi serverga qarataman. Sayt, panel va botda manzilni almashtirish shart emas." To'g'ri va to'liq. Qo'shimcha: yangi serverga domen avval qo'shiladi (HTTPS sertifikati uchun); DNS yozuvi 1 soatgacha keshda turadi (TTL 3600), shuning uchun eski server darhol o'chirilmaydi.
- **Holat:** understood

## 2026-12-26 — Qidiruv: so'z ichidan emas, so'z boshidan
- **Faza / stage:** 4 / qidiruvni yaxshilash, 2-bosqich
- **Qaror / vaziyat:** Matn so'zlarga (token) bo'linadi va so'rov so'zi tokenning boshi bilan solishtiriladi. To'liq mos kelganlar oldin chiqadi.
- **Nega:** `"etik" in "kosmetika"` rost bo'lgani uchun etik qidirgan odamga 12 ta kosmetika do'koni chiqardi. `startswith` buni yo'qotadi, "krossovka" → "krossovkasi" esa ishlayveradi.
- **Muqobil:** Faqat to'liq so'z — qo'shimchali so'zlar ("krossovkasi") va oxirigacha yozilmagan so'rov topilmay qoladi.
- **Tekshiruv savoli:** Python'da `sorted()` teng elementlar tartibini saqlaydi. Bu "to'liq mos so'z oldin, qolganlari nom bo'yicha" qoidasiga qanday yordam beradi?
- **Holat:** needs review

## 2026-12-26 — Vaqtga bog'liq belgi keshda eskirmasin
- **Faza / stage:** 4 / do'konlar sahifasi, 3-bosqich
- **Qaror / vaziyat:** "Ochiq/Yopiq" serverda emas, brauzerda hisoblanadi: `useNow` birinchi chizishda `null` qaytaradi, keyin har daqiqada yangilanadi.
- **Nega:** Sahifa keshda turadi. Serverda soat 21:59 da yozilgan "Ochiq" soat 22:05 da ham ko'rinib turardi.
- **Muqobil:** Sahifani har so'rovda serverda yig'ish — to'g'ri ishlaydi, lekin sekinroq va serverga yuk.
- **Tekshiruv savoli:** Nega vaqt telefonning o'z soat mintaqasida emas, `Asia/Tashkent` da hisoblanadi?
- **Holat:** needs review

## 2026-12-26 — Bitta kartada ikki havola: `position: absolute`
- **Faza / stage:** 4 / do'konlar sahifasi, 3-bosqichdan keyingi tuzatish
- **Qaror / vaziyat:** Telefonda "Xaritada" havolasi kartaning pastki o'ng burchagiga `position: absolute` bilan qo'yildi. Matn uning tagiga kirmasligi uchun oxirgi qatorga `padding-right` berildi.
- **Nega:** Havolani do'kon havolasi ichiga qo'yib bo'lmaydi (havola ichida havola — noto'g'ri HTML). Alohida qator esa har kartaga ~44 px qo'shardi.
- **Muqobil:** Faqat belgi (📍) qoldirish — joy ko'proq tejaladi, lekin yozuvsiz belgi hammaga tushunarli emas.
- **Tekshiruv savoli:** Nega "Xaritada" havolasini `<Link className="store-card">` ichiga ko'chirib qo'ya qolmadik?
- **Holat:** needs review

## 2026-12-26 — Bitta ekran uchun bitta rasm: `<picture>`, `preload media`, `srcset/sizes`
- **Faza / stage:** 4 / bosh sahifa, 4-bosqich
- **Qaror / vaziyat:** Hero ikki faylda: telefonga 800x960, kompyuterga 1920. `<picture>` + ikkita `preload` qarama-qarshi `media` bilan, shuning uchun har ekran faqat bittasini yuklaydi. Kategoriyalar uchun `srcset` (480w, 800w) va `sizes`.
- **Nega:** Sekin 4G'da har bayt muhim: 1920 px lik rasm telefonga 3 baravar ortiqcha. Preload rasmni HTML boshida e'lon qiladi, `<img>` gacha kutilmaydi (kutish 382 → 141 ms).
- **Muqobil:** `next/image` — o'zi o'lchaydi, lekin Vercel'ning rasm limitini sarflaydi; biz rasmlarni oldindan siqib qo'ydik.
- **Tekshiruv savoli:** Preload'larning `media` qiymatlari bir-biriga aniq qarama-qarshi bo'lmasa (masalan, ikkalasi ham 600 px da mos kelsa), nima bo'ladi?
- **Holat:** needs review

## 2026-12-28 — Rang tokenlari qatlami: butun saytni bitta faylda qayta bo'yash
- **Faza / stage:** 4 / yangi dizayn, 1-bosqich
- **Qaror / vaziyat:** Ranglar `tokens.css` da almashtirildi. Komponentlar `--color-accent` kabi vazifa nomini ishlatadi, shuning uchun sahifalar kodi o'zgarmadi. Sariq rang oq fonda matn sifatida ishlatilmaydi.
- **Nega:** Sariqning oq fondagi kontrasti 1.6:1, kerakli chegara 4.5:1 (WCAG AA). Ko'k matnli sariq tugmada esa 11.6:1.
- **Muqobil:** Har komponentda rangni qo'lda almashtirish — ko'p ish, biror joy albatta unutiladi.
- **Tekshiruv savoli:** Nega tokenni `--yellow` emas, `--color-accent` deb vazifasi bilan nomlaymiz?
- **Holat:** understood (2026-12-28: "rang o'zgarishi mumkin, lekin vazifa o'zgarmaydi")

## 2026-12-28 — `unicode-range` va zaxira shriftning `size-adjust` i
- **Faza / stage:** 4 / yangi dizayn, 1-bosqich
- **Qaror / vaziyat:** Montserrat ikki faylga bo'lindi: lotin va kirill. Zaxira Arial 110% ga kengaytirildi.
- **Nega:** Brauzer `unicode-range` ga qarab faqat sahifada bor harflar faylini yuklaydi. Kengaytirilgan zaxira tufayli asl shrift kelganda matn deyarli siljimaydi (CLS).
- **Muqobil:** Bitta katta fayl — oddiyroq, lekin o'zbekcha sahifa ham kirill harflarini yuklardi.
- **Tekshiruv savoli:** `/uz` sahifasi kirill faylini nega yuklamaydi?
- **Holat:** needs review

## 2026-12-28 — Telefon menyusi: `aria-expanded` va holatni yo'l (pathname) bilan bog'lash
- **Faza / stage:** 4 / yangi dizayn, 2-bosqich
- **Qaror / vaziyat:** Menyu "ochiq/yopiq" emas, "qaysi sahifada ochilgan" deb saqlanadi (`openOn === pathname`). Tugmada `aria-expanded` va aniq nom bor, Esc bosilganda fokus tugmaga qaytadi.
- **Nega:** Header sahifalar almashganda qayta yaratilmaydi, shuning uchun oddiy `open = true` yangi sahifada ham ochiq qolardi. Ekran o'quvchi foydalanuvchi esa menyu holatini faqat `aria-expanded` dan biladi.
- **Muqobil:** `useEffect` ichida sahifa o'zgarganda yopish — ishlaydi, lekin sahifa bir lahza ochiq menyu bilan chiziladi.
- **Tekshiruv savoli:** Nega "Bosh sahifa" uchun `pathname.startsWith("/uz")` yetarli emas?
- **Holat:** needs review (2026-12-28: "rus tilida xatolik berishi mumkin" — qisman; asosiysi: `/uz/stores` ham `/uz` bilan boshlanadi)

## 2026-12-28 — Rasm ustidagi matn kontrastini ko'z bilan emas, piksel bilan o'lchash
- **Faza / stage:** 4 / yangi dizayn, 3-bosqich
- **Qaror / vaziyat:** Hero matni ostidagi haqiqiy piksellar 11 kenglikda, uz va ru'da o'lchandi. Birinchi variantda 1024 px da 2.7:1 chiqdi, soya kuchaytirilib, eng pasti 5.4:1 bo'ldi.
- **Nega:** Rasm ekran bilan birga siljiydi: 1280 px da matn qorong'i osmonda, 1024 px da yorug' deraza ustida qoladi. Bitta ekranda "yaxshi ko'rinadi" degani yetarli emas.
- **Muqobil:** Matn ostiga tekis rangli quti qo'yish — kontrast kafolatlanadi, lekin rasm yopiladi.
- **Tekshiruv savoli:** Nega ruscha sahifada kontrast o'zbekchadan boshqacha chiqdi, rasm bir xil-ku?
- **Holat:** needs review

## 2026-12-29 — Bitta komponent, bitta ma'no: sariq "bos", ko'k "tanlangan"
- **Faza / stage:** 4 / yangi dizayn, 4-bosqich
- **Qaror / vaziyat:** Asosiy tugma rangi bitta joyda, `.button` klassida o'zgartirildi. Tanlangan blok, qavat va filtrlar ko'k qoldi.
- **Nega:** Rang ma'no beradi. Tugma ham, tanlov ham sariq bo'lsa, foydalanuvchi nimani bosishni va nima tanlanganini ajrata olmaydi.
- **Muqobil:** Har sahifaga alohida tugma klassi — tez, lekin keyin har bir o'zgarishni besh joyda qilish kerak.
- **Tekshiruv savoli:** `.button` ni o'zgartirishdan oldin nega u ishlatilgan hamma joyni qidirib chiqish kerak?
- **Holat:** understood (2026-12-29: o'z so'zi bilan: bir marta yaratilib ko'p joyda ishlatiladi, qolgan joylar ham o'zgarganini tekshirish kerak)

## 2026-12-29 — CLS: sahifa yuklanayotganda nega "sakraydi"
- **Faza / stage:** 4 / yangi dizayn, 5-bosqich
- **Qaror / vaziyat:** Do'konlar ro'yxati brauzerda chiziladi. U chiqquncha footer yuqorida turib, keyin pastga sakrardi. Kutish vaqtida bir ekran balandligida bo'sh joy band qilindi.
- **Nega:** Google sakrashni CLS bilan o'lchaydi (0.1 gacha yaxshi); foydalanuvchi esa bosmoqchi bo'lgan joyidan adashadi.
- **Muqobil:** Ro'yxatni serverda chizish — eng to'g'ri yechim, lekin qidiruv va URL bilan ishlaydigan qismni qayta yozish kerak.
- **Tekshiruv savoli:** Footer rangi o'zgargani uchun emas, nima uchun sakrash yangi dizaynda kuchaydi?
- **Holat:** needs review
