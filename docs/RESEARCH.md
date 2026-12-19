# RESEARCH — Faza 2 tadqiqoti

> Barcha faktlar **2026-12-15** da veb-qidiruv orqali tekshirildi (qidiruv natijalari xulosasi; sahifalarning o'zi to'liq o'qilmagan).
> **Faktlar** manba bilan, **mening fikrim** alohida bo'limda (5-bo'lim). Ishonch darajasi: 🟢 rasmiy manba, 🟡 vendor/blog, 🔴 manbalar bir-biriga zid.
> Narx va limitlar tez o'zgaradi: Faza 5 (deploy) dan oldin qayta tekshiriladi.

## 1. O'xshash loyihalar (savdo markazi portallari va xarita yechimlari)

Eslatma: qidiruv asosan **vendor** (xizmat sotuvchi) sahifalarini topdi. Ular mustaqil baho emas, faqat "bozorda nima bor" ni ko'rsatadi.

| # | Loyiha | Nima qiladi | Bizga foydasi | Ishonch | Manba |
|---|---|---|---|---|---|
| 1 | Mappedin (savdo markazlari) | Ko'p qavatli interaktiv xarita, do'kon kartochkasi (logo, foto, havola), kategoriya filtri, QR/SMS orqali telefonga o'tkazish | Do'kon kartochkasi va qavat almashtirish funksiyalari bizning PRD bilan mos | 🟡 | [Mappedin malls](https://www.mappedin.com/verticals/malls), [Chadstone](https://www.mappedin.com/map-gallery/chadstone-shopping-centre/) |
| 2 | Sawgrass Mills (Mappedin xaritasi) | Bir qavatli katta markaz: qidiruv va kategoriya filtri yo'l topishga yordam beradi | Qavat yo'q joyda ham qidiruv/filtr asosiy | 🟡 | [Sawgrass Mills](https://www.mappedin.com/map-gallery/sawgrass-mills/) |
| 3 | Mapme (Music City Mall misoli) | 130 ta do'konni rangli xaritada, qavat rejasi illyustratsiyasi asosida | Reja asosida rangli, sodda xarita ham yetarli bo'lishi mumkin | 🟡 | [Mapme blog](https://cdn.mapme.com/blog/best-practices-for-interactive-mall-maps/) |
| 4 | ExpoFP (shopping center floor plans) | Savdo markazlari uchun interaktiv reja yechimi | Tijorat muqobil: bizda o'zimiz qilamiz | 🟡 | [ExpoFP](https://expofp.com/shopping-center-floor-plans) |
| 5 | MapsPeople (mall maps) | Ichki xarita yechimi savdo markazlari uchun | Tijorat muqobil | 🟡 | [MapsPeople](https://www.mapspeople.com/industries/mall-maps) |
| 6 | Mall Maverick (digital directories) | Tenant ro'yxatini bitta CMS dan hamma ekranlarga yetkazadi | "Bir joydan yangilash" g'oyasi bizning admin panelga mos | 🟡 | [Mall Maverick](https://www.mallmaverick.com/features/digital-directories) |
| 7 | Codrops: Interactive 3D Mall Map | 3D xarita demosi (2016) | Zamonaviy ko'rinish g'oyasi; murakkab, MVP uchun ortiqcha | 🟡 | [Codrops](https://tympanus.net/codrops/2016/04/13/interactive-3d-mall-map/) |
| 8 | Mega Planet (Toshkent) | Rasmiy sayt megaplanet.uz ko'rsatilgan; ish vaqti 10:00–23:00 | Mahalliy raqobatchi; sayt va katalogi tekshirilmadi | 🟡 | [Yandex Maps](https://yandex.com.tr/maps/org/mega_planet/207923975714/), [Orexca](https://www.orexca.com/uzbekistan/tashkent/malls.htm) |
| 9 | Samarqand Darvoza (Toshkent) | Rasmiy do'konlar katalogi topilmadi: faqat uchinchi tomon ro'yxatlari (Golden Pages, Afisha) | Mahalliy markazlarda rasmiy raqamli katalog kam: imkoniyat | 🟡 | [Golden Pages](https://www.goldenpages.uz/uz/company/?Id=75574), [Afisha](https://www.afisha.uz/ru/places/samarqand-darvoza) |

**Umumiy naqshlar (vendor manbalar):** qidiruv va kategoriya filtri, boy do'kon kartochkasi, qavat almashtirgich, ilova yuklamasdan brauzerda ishlash, QR/SMS orqali telefonga yo'l o'tkazish, o'zgarishlar "jonli" bo'lishi uchun o'zi-o'zi yangilash CMS ([Mappedin](https://www.mappedin.com/resources/blog/best-mall-directory-navigation-system/), [Mall Maverick](https://www.mallmaverick.com/features/digital-directories), [Look Digital Signage](https://www.lookdigitalsignage.com/blog/mall-directory-ux-digital-signage)).
**Yagona operator ma'lumoti:** Mall of America: ilovada ~40 soniya, jismoniy kiosk-direktoriyada ~3 daqiqa (2017, eskirgan) ([Chain Store Age](https://chainstoreage.com/real-estate/digital-directory-keeps-mall-america-traffic-moving)). Xulosa qilish uchun kuchsiz dalil.
**Yetishmayotgan dalil:** mahalliy (O'zbekiston) markazlarning rasmiy saytlari to'liq ko'rilmadi; foydalanuvchi xulq-atvori haqida mustaqil tadqiqot topilmadi.

## 2. Qiyin qism: interaktiv SVG qavat xaritasi

Faktlar:
- Tayyor, keng qo'llaniladigan **mustaqil ochiq kodli** "do'kon xaritasi" kutubxonasi topilmadi; topilganlar WordPress plaginlari (MapSVG, Floorplans Lite, PicPoints) yoki kam yulduzli/eski loyihalar (mapgtjs, js_indoor_map) edi. 🟡 ([MapSVG](https://wordpress.org/plugins/mapsvg-lite-interactive-vector-maps/), [js_indoor_map](https://github.com/tsoto111/js_indoor_map)).
- **svg-pan-zoom** (bumbu): SVG ni sichqoncha/sensor bilan siljitish va masshtablash; versiya 3.6.2, BSD-2-Clause litsenziya; `<img>` ichidagi SVG da ishlamaydi (SVG sahifaga to'g'ridan-to'g'ri qo'yilishi kerak); yashirin SVG ni qo'llab-quvvatlamaydi. 🟢 ([GitHub](https://github.com/bumbu/svg-pan-zoom)). Multi-touch va TypeScript uchun fork: [dash14/svg-pan-zoom](https://github.com/dash14/svg-pan-zoom).
- TZ yondashuvi: reja SVG poligonlarga aylantiriladi, har zona `store_id` ga bog'lanadi (buyurtmachi TZ si, 6-bo'lim).
- Mapme misolida xarita reja illyustratsiyasiga asoslangan va 130 do'konni rangli ko'rsatadi: ya'ni oddiy 2D rang yetarli ([Mapme](https://cdn.mapme.com/blog/best-practices-for-interactive-mall-maps/)).

Yondashuvlar (solishtirish):
| Yondashuv | Afzalligi | Kamchiligi |
|---|---|---|
| A. Qo'lda SVG (har zona `<path id="zone-12">`) + oddiy JS + svg-pan-zoom | Eng yengil, to'liq nazorat, brauzer ichida tez, o'rganish uchun foydali | SVG ni qo'lda tayyorlash vaqt oladi |
| B. Tijorat xizmat (Mappedin, ExpoFP, MapsPeople) | Tayyor, yo'l topish bor | Pullik, mijozga bog'liqlik, portfolioda "o'zimiz qildik" yo'q |
| C. WordPress + MapSVG | Tez | Python emas, nazorat kam, litsenziya va cheklovlar |
| D. 3D xarita | Chiroyli | Og'ir, mobil Lighthouse ga zarar, MVP uchun ortiqcha |

## 3. Backend stack (Python)

Faktlar:
- **Django** da tayyor admin panel bor; kontent-boy saytlar uchun asosiy sabab shu deb ko'rsatiladi. **FastAPI** da admin yo'q (SQLAdmin kabi jamoa yechimlari kam yetuk); u async API uchun kuchli. Ba'zi jamoalar gibrid ishlatadi. 🟡 ([DEV: FastAPI vs Django 2026](https://dev.to/wizcodes/fastapi-vs-django-for-startups-2026-5f84), [JetBrains](https://blog.jetbrains.com/pycharm/2023/12/django-vs-fastapi-which-is-the-best-python-web-framework/)). Manbalar blog; ba'zi raqamlar manbasiz, shuning uchun solishtirishdagi foizlarga ishonmadim.
- Django **i18n**: shablon va matn tarjimasi `.po` fayllari va `gettext`; **model ma'lumotini** (do'kon nomi/tavsifi) tarjima qilish Django yadrosida yo'q, uchinchi tomon paketlari (django-modeltranslation, django-translated-fields) kerak. 🟢/🟡 ([Django docs: Translation](https://docs.djangoproject.com/en/dev/topics/i18n/translation/), [Django Forum](https://forum.djangoproject.com/t/translations-model/39862)).
- **django-modeltranslation** admin da `TranslationAdmin`/`TabbedTranslationAdmin` orqali har til maydonini tahrirlash imkonini beradi va zaxira til (fallback) sozlanadi. 🟡 ([GitHub docs](https://github.com/deschler/django-modeltranslation/blob/0.7.3/docs/modeltranslation/admin.rst)). Eslatma: natijalar eski versiya hujjatlarini ham aralashtirgan; o'rnatishdan oldin joriy versiya tekshiriladi.
- Telegram Mini App (keyingi bosqich): server `initData` ni bot token asosida HMAC-SHA-256 bilan tekshirishi va `auth_date` ni cheklashi kerak; `initDataUnsafe` ga ishonib bo'lmaydi. 🟢 ([Telegram Mini Apps](https://core.telegram.org/bots/webapps), [Init Data](https://docs.telegram-mini-apps.com/platform/init-data)). Bu Python da ham amalga oshiriladi, shuning uchun Python tanlovi bot bosqichiga to'sqinlik qilmaydi.

Stack variantlari:
| Variant | Tarkibi | Afzallik | Kamchilik |
|---|---|---|---|
| S1: Django monolit | Django (shablonlar, server tomonida render) + Django admin + modeltranslation + oddiy JS (xarita) + PostgreSQL | Admin tayyor (TZ ning admin talabi), SEO uchun server render, bitta loyiha, tez, sizning Python bilimingizga mos | Ko'p-sahifali SPA ko'rinishi uchun JS ni qo'lda yozish kerak; Django ORM asosan sinxron |
| S2: FastAPI + alohida frontend (React/Next.js) | FastAPI API + SQLAlchemy + admin alohida (SQLAdmin yoki o'zimiz) | Zamonaviy API, TZ dagi Next.js tavsiyasiga yaqin | Admin ni o'zimiz yoki kam yetuk kutubxona bilan qilish; ikki loyiha; frontend ham o'rganish; 1–2 haftaga og'ir |
| S3: Gibrid (Django admin + FastAPI public API) | Ikkalasi bitta bazada | Har birining kuchli tomoni | Murakkablik MVP uchun ortiqcha |

Tekshirilmagan: Next.js, Wagtail/boshqa CMS, HTMX va Flask alohida o'rganilmadi (vaqt va natija tufayli).

## 4. Hosting va ma'lumotlar bazasi (limitlar 2026-12-15 bo'yicha)

| Xizmat | Limit | Ishonch | Manba |
|---|---|---|---|
| Render (bepul web) | 15 daqiqa trafik bo'lmasa uxlaydi, uyg'onishi ~1 daqiqa; mahalliy fayllar yo'qoladi; oyiga 750 bepul soat | 🟢 | [Render FAQ](https://render.com/docs/faq), [Render: sleep/cold starts](https://render.com/articles/do-render-apps-sleep-or-have-cold-starts) |
| Render (bepul Postgres) | 1 GB, yaratilgandan 30 kundan keyin tugaydi (+14 kun muhlat) | 🟢 | [Render](https://render.com/articles/do-render-apps-sleep-or-have-cold-starts) (qidiruv xulosasi) |
| Neon (bepul Postgres) | Muddatsiz; 1 GB har loyiha, 100 CU-soat/oy; limit oshsa yozuv rad etiladi, haq olinmaydi | 🟢 | [Neon plans](https://neon.com/docs/introduction/plans), [Free plan limits](https://neon.com/faqs/free-plan-limits-and-quotas) |
| Supabase (bepul) | 500 MB baza, 2 ta faol loyiha; kam faoliyatda ~1 haftadan keyin pauza | 🟢 | [Supabase pricing](https://supabase.com/pricing), [Pausing FAQ](https://supabase.com/kb/faqs/platform/free-project-pausing) |
| PythonAnywhere (bepul) | 1 web ilova, 512 MB disk, CPU kuniga 100 soniya, tashqi so'rovlar faqat ruxsat ro'yxati orqali, o'z domen yo'q | 🟡 (raqobatchi manbalar bor) | [PA help](https://help.pythonanywhere.com/pages/FreeAccountsFeatures/), [PA pricing](https://www.pythonanywhere.com/pricing/) |
| Fly.io / Railway | Manbalar zid: Fly.io bepul rejasi yo'q yoki 7 kunlik sinov; Railway: bir joyda $5 sinov krediti 30 kun, boshqasida oylik $5 | 🔴 | [flaviocopes (Sep 2026)](https://flaviocopes.com/hosting-free-tiers/) (rasmiy sahifalar tekshirilmadi) |
| Vercel | Frontend/serverless; o'z bazasi yo'q | 🟡 | yuqoridagi qidiruv natijasi |

**Lighthouse:** laboratoriya o'lchovi; maydon (real foydalanuvchi) ko'rsatkichlariga har doim mos kelmaydi; Lighthouse INP ni o'lchay olmaydi (TBT dan foydalanadi); LCP "yaxshi" ≤ 2.5 s, CLS ≤ 0.1, INP ≤ 200 ms. Joriy ball vaznlari tekshirilmadi (versiya bo'yicha o'zgargan). 🟢 ([web.dev Vitals](https://web.dev/articles/vitals), [Lighthouse LCP](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-largest-contentful-paint)).

## 5. Mening fikrim va tavsiyam (faktlardan alohida)

1. **Stack: S1, Django monolit.** Sabab: (a) TZ admin panel, o'zgarishlar jurnali va kontent boshqaruvini talab qiladi, Django da admin tayyor; (b) server tomonida render SEO va mobil tezlik (Lighthouse ≥ 80) uchun qulay; (c) siz Python backend dasturchisiz, 1–2 haftada yangi frontend framework o'rganish xavfini kamaytiradi; (d) Telegram bot va Mini App keyin Python da qo'shiladi. Buyurtmachining Next.js tavsiyasi majburiy emas, uni `decisions.md` da asoslab rad etamiz (Faza 3).
2. **Ikki til:** modeltranslation (yoki shunga o'xshash) bilan har matn maydoni uz va ru qiymat saqlaydi; interfeys matnlari `.po` fayllarida. Bu PRD dagi F10 (Must) ga mos.
3. **Xarita: yondashuv A.** Qo'lda tayyorlangan SVG + sodda JS + svg-pan-zoom. Demo uchun 2 qavatli o'ylab topilgan reja chizamiz. Bu eng xavfli qism, shuning uchun birinchi stageda prototip.
4. **Hosting:** demo uchun Render (web) + Neon (Postgres). Render ning bepul Postgres i 30 kunda tugaydi, Neon esa muddatsiz. Kamchilik: bepul web ~1 daqiqa uxlab qoladi, mijozga ko'rsatishdan oldin saytni oldindan ochib qo'yish kerak, yoki pullik web reja olinadi (uning narxi tekshirilmadi: topilgan "$7/oy" bir blogda Render **Postgres** uchun aytilgan). Faza 5 da rasmiy narxlar qayta tekshiriladi.
5. **MVP ga ta'siri:** tadqiqot PRD doirasini o'zgartirmaydi, yangi MUST funksiya qo'shilmaydi. Taklif sifatida (talab emas): do'kon kartochkasida "ulashish" havolasi va telefonga QR (vendor naqshlaridan), 2-bosqich.

## 6. Hali tekshirilmagan / qo'lda tekshirish kerak
- Mega Planet va boshqa mahalliy markazlarning rasmiy saytlari (katalog bormi, qanday).
- Render/Railway/Fly.io ning **rasmiy** narx sahifalari (hozir bloglar va qidiruv xulosasi).
- Lighthouse joriy ball vaznlari.
- django-modeltranslation ning joriy versiyasi va Django oxirgi versiyasi bilan mosligi.
- O'zbekistonda hosting va domen (`.uz`) narxlari va talablari.
- Shaxsiy ma'lumot qonuni (yurist bilan, buyurtmachi tomoni).

## 7. Qanday tadqiq qildim (o'rganish uchun)
- Qidiruvlarni mavzu bo'yicha ajratdim: o'xshash mahsulot, qiyin qism (xarita), stack, hosting, mahalliy kontekst.
- Hosting limitlari tez o'zgargani uchun **rasmiy domenlar** bilan ikkinchi marta qidirdim (neon.com, supabase.com, render.com). Bloglar o'rtasida Fly.io va Railway bo'yicha zid ma'lumot chiqdi, shuning uchun ularni 🔴 deb belgilab, tavsiyaga kiritmadim.
- Raqobatchi sayt (Appliku, InstaPods) manbalarini PythonAnywhere uchun "ikkilamchi" deb oldim: ularning manfaati bor.

## 8. Dasturchi qarori va qo'shimcha faktlar (2026-12-15)

**Qaror (dasturchi):** frontend **Next.js**; deploy: frontend **Vercel**, backend **Railway**, baza **Neon**. Bu mening 5-bo'limdagi tavsiyamdan (Django monolit) farq qiladi; dasturchi ko'rsatmasi ustun (AGENTS.md precedence), `decisions.md` ga yozildi. 5-bo'lim tarixiy yozuv sifatida qoladi.

Qo'shimcha faktlar:
- **Railway:** Hobby reja $5/oy, ichida $5 foydalanish; yangi hisob 30 kunlik sinov va bir martalik $5 kredit oladi, tugagach deployment to'xtatiladi. Hujjatlar bepul rejani oyiga $5 kredit deydi, eski sahifa va forum esa $1 deydi: 🔴 zid. ([Railway plans](https://docs.railway.com/pricing/plans), [Free plan](https://docs.railway.com/pricing/free-plan), [Pricing](https://railway.com/pricing))
- **Vercel Hobby:** rasmiy shart bo'yicha faqat shaxsiy yoki notijorat foydalanish; Vercel Hobby shartlarini o'zgartirishi yoki to'xtatishi mumkin; Hobby da 100 GB uzatish va 1 000 000 funksiya chaqiruvi/oy; limitdan oshsa 30 kun kutish kerak bo'lishi mumkin. Mijoz uchun real loyiha "notijorat" ga kiradimi, rasmiy manba aniq aytmaydi. 🟢/🟡 ([Terms](https://vercel.com/legal/terms), [Fair use](https://vercel.com/docs/limits/fair-use-guidelines))
- **Neon:** muddatsiz bepul reja, 1 GB/loyiha (3-bo'lim jadvali).

**Bu qaror nimani o'zgartiradi (fikr, Faza 3 da aniqlanadi):**
1. Ikki alohida loyiha: Next.js va Python API. Bu setup vaqtini oshiradi; 1–2 hafta uchun xavf (PRD R1).
2. Admin panel: Next.js da tayyor admin yo'q. Agar backend Django bo'lsa, Django admin o'z holicha ishlaydi va TZ ning admin va jurnal talabini qoplaydi. FastAPI tanlansa, admin ni o'zimiz yozamiz yoki SQLAdmin ishlatamiz (OPEN_QUESTIONS #21).
3. Ikki til: Next.js da marshrutlash (`/uz`, `/ru`) va interfeys matnlari kutubxonasi kerak (tadqiq qilinmagan), baza ma'lumoti esa backend da ikki tilli maydonlar bilan saqlanadi.
4. SEO va tezlik: Next.js server render qiladi, bu TZ ning SEO talabiga mos. Lighthouse ni hali tekshirmadik.
5. Xarita: React ichida SVG; svg-pan-zoom `<img>` bilan ishlamaydi, SVG inline bo'lishi kerak.
6. Ikki xizmat orasida CORS, muhit o'zgaruvchilari va maxfiy kalitlarni Vercel va Railway da sozlash kerak (AGENTS.md: maxfiy kalit `NEXT_PUBLIC_` da bo'lmasin).
7. Xarajat/limit: Vercel Hobby shartlari (OPEN_QUESTIONS #19) va Railway bepul reja (#20) hali noaniq.

**Tekshirilmagan (Faza 3 dan oldin):** Next.js va i18n kutubxonalari, Next.js ni Vercel da ishga tushirish limitlari, Railway da Python hosting tafsilotlari.


## 9. Telegram bot (2026-12-17)

**Faktlar (manba, tekshirilgan sana 2026-12-17):**
- Bot API ning eng oxirgi topilgan versiyasi 10.3 (2026-08-24); botlar oddiy HTTPS so'rovlar bilan ishlaydi (`sendMessage`, `getUpdates`, `setWebhook` ...). Manba: [Bot API changelog](https://core.telegram.org/bots/api-changelog), [Bot API](https://core.telegram.org/bots/api).
- `setWebhook` ga `secret_token` (1–256 belgi, `A-Z a-z 0-9 _ -`) berilsa, Telegram har so'rovda uni `X-Telegram-Bot-Api-Secret-Token` sarlavhasida yuboradi; tokensiz webhook manzilini topgan har kim so'rov yubora oladi. Manba: [Hookdeck: Telegram webhooks](https://hookdeck.com/webhooks/platforms/guide-to-telegram-webhooks-features-and-best-practices).
- aiogram 3 va python-telegram-bot (v20+) to'liq asinxron (asyncio); pyTelegramBotAPI (telebot) sinxron rejimga ega, oxirgi topilgan reliz 4.29.1 (2025-09-03). Manba: [libhunt taqqoslash](https://www.libhunt.com/compare-aiogram-vs-python-telegram-bot), [lyz-code: Python Telegram](https://lyz-code.github.io/blue-book/python-telegram), [ecosyste.ms: pyTelegramBotAPI](https://packages.ecosyste.ms/api/v1/registries/pypi.org/packages/pytelegrambotapi).

**Taqqoslash:**

| Variant | Afzalligi | Kamchiligi |
|---|---|---|
| O'z kichik klientimiz (stdlib `urllib`) + Django view | Yangi paket yo'q; sinxron Django bilan bir xil; handlerlar oddiy funksiya, tokensiz test qilinadi; webhook Django ichida | Bot API ning faqat kerakli ~8 metodini o'zimiz yozamiz |
| pyTelegramBotAPI | Sinxron, oson boshlash | Qo'shimcha paket; o'z holat (state) mexanizmi, Django bazasidagi holat bilan ikki joy |
| aiogram 3 / python-telegram-bot | Katta imkoniyatlar, FSM | Asinxron: sinxron Django view va ORM bilan ko'prik kerak |

**Mening tavsiyam (fikr):** o'z kichik klientimiz. Botga ~8 metod kerak, hammasi bir HTTPS so'rov; mantiq (qidiruv, kartochka, ijarachi tasdig'i) baribir Django modellari ustida. Bot katta bo'lsa (to'lov, guruhlar, ko'p holatli dialoglar) aiogram ga o'tish qayta ko'riladi.

**Tekshirilmagan:** Docker ichidan `api.telegram.org` ga ulanish (Lighthouse uchun internet yo'q edi); real token bilan sinov dasturchi tokeni qo'ygandan keyin.

### 9.1 Telegram Mini App (2026-12-17)
**Faktlar** ([Mini Apps docs](https://core.telegram.org/bots/webapps), [Bot API: setChatMenuButton, WebAppInfo](https://core.telegram.org/bots/api#setchatmenubutton)):
- SDK: `https://telegram.org/js/telegram-web-app.js`; `window.Telegram.WebApp` da `initData` (serverda tekshirish uchun), `initDataUnsafe` ("ishonmang"), `ready()`, `expand()`, `BackButton` (6.1+), `setHeaderColor`/`setBackgroundColor` (6.1+, istalgan rang 6.9+), `openLink`, `openTelegramLink`, `isVersionAtLeast`.
- initData tekshiruvi: `secret_key = HMAC_SHA256(key="WebAppData", msg=bot_token)`; `hash` dan boshqa barcha maydonlar alifbo tartibida `key=value`, `\n` bilan; `hex(HMAC_SHA256(key=secret_key, msg=data_check_string)) == hash`; `auth_date` bilan eskirgan ma'lumotni rad etish tavsiya etiladi. Uchinchi tomon uchun alohida Ed25519 `signature` tekshiruvi bor (bizga kerak emas, bizda token bor).
- Ishga tushirish: inline `web_app` tugmasi (faqat shaxsiy chat), menyu tugmasi (`setChatMenuButton` + `MenuButtonWebApp {type: "web_app", text, web_app: {url}}`), oddiy klaviatura tugmasi. `WebAppInfo.url` — HTTPS manzil.
- 2026-07-20 dan Mini App metodlari asl Mini App domenidan boshqa domenlarda bloklanadi (BotFather da o'chirish mumkin). Bizda Mini App va sayt bitta domen.
**Tekshirilmagan:** haqiqiy Telegram ilovasida (Android/iOS/Desktop) ochish — ochiq HTTPS manzil (deploy) kerak; `tel:` havolasi (OPEN_QUESTIONS #29).

## 10. Xodimlar admin paneli (2026-12-18)

Qanday qidirdim: har kutubxona versiyasini **PyPI/npm dan to'g'ridan-to'g'ri** (`pip index versions`, `npm view`) tekshirdim — qidiruv natijalaridagi versiyalar bir-biriga zid edi (masalan, pyotp uchun 2.9.0, 2.12.1, 2.12.2 — haqiqiysi 2.12.5). Rasmiy hujjatlarga (readthedocs, docs.railway.com, developers.cloudflare.com, django-rest-framework.org) ishondim, blog va forumlarni faqat qo'shimcha sifatida.

### 10.1 Faktlar (tekshirilgan 2026-12-18)
| Mavzu | Fakt | Manba |
|---|---|---|
| django-otp | Oxirgi versiya 1.8.1 (PyPI). Django 5.2 qo'llovi v1.6.0 dan (2025-04-02). 1.7.5 (2026-10-16): tasdiqlanmagan qurilma sessiyalarini bekor qilish | `pip index versions`; [changelog](https://django-otp-official.readthedocs.io/en/stable/changes.html), [CHANGES.rst](https://raw.githubusercontent.com/django-otp/django-otp/HEAD/CHANGES.rst) |
| django-otp | `OTPMiddleware` auth middleware'dan keyin; `request.user.is_verified()` beradi; `StaticDevice` — bir martalik tiklash kodlari, ishlatilgach o'chadi | [middleware.py](https://github.com/django-otp/django-otp/blob/master/src/django_otp/middleware.py), [otp_static](https://django-otp-official.readthedocs.io/en/stable/_modules/django_otp/plugins/otp_static/models.html) |
| pyotp | Oxirgi 2.12.5 (PyPI) — faqat TOTP hisoblash, model va sessiya yo'q | `pip index versions`; [PyPI](https://pypi.org/project/pyotp) |
| qrcode | 8.3.1 (PyPI) — QR rasmini serverda yasash | `pip index versions` |
| DRF + sessiya | SessionAuthentication bilan "xavfli" so'rovlarga CSRF token kerak; login view doim CSRF bilan; JS `csrftoken` cookie'ni o'qib `X-CSRFToken` sarlavhasida yuboradi | [AJAX, CSRF & CORS](https://www.django-rest-framework.org/topics/ajax-csrf-cors/), [Authentication](https://www.django-rest-framework.org/api-guide/authentication/), [Testing](https://www.django-rest-framework.org/api-guide/testing/) |
| Django CSRF | Origin/Referer tekshiriladi; proxy boshqa origin ko'rsatsa `CSRF_TRUSTED_ORIGINS` | [Settings](https://docs.djangoproject.com/en/6.1/ref/settings/) |
| Railway disk | Konteyner diski vaqtinchalik (har deploy toza obraz); Volume deploydan keyin saqlanadi; hajm Free/Trial 0.5 GB, Hobby 5 GB, Pro 50 GB; volume bilan deployda qisqa uzilish | [Volumes](https://docs.railway.com/volumes/reference), [Backups](https://docs.railway.com/volumes/backups) |
| Cloudflare R2 | Bepul: 10 GB-oy Standard, 1 mln Class A, 10 mln Class B; chiqish (egress) bepul; keyin $0.015/GB-oy | [R2 pricing](https://developers.cloudflare.com/r2/pricing) |
| django-storages | 1.14.6 (PyPI) — S3-mos saqlash (R2 ham S3 API) uchun Django backend | `pip index versions` |
| SVG xavfi | SVG ichida `script`, `on*` hodisalar, `foreignObject`, tashqi resurs va entity bo'lishi mumkin; yo'llar: SVG qabul qilmaslik, PNG ga aylantirish, yoki ruxsat ro'yxati bilan tozalash + xavfsiz sarlavhalar; parserda tashqi entity va DTD o'chiq | [ASVS 5 V1.3.4 sharhi](https://www.safeguard.sh/resources/blog/asvs-5-v1-3-4-sanitize-svg-uploads), [svg-xss](https://techearl.com/svg-xss), [Salesforce SVG allowlist](https://developer.salesforce.com/docs/platform/lwc/guide/security-lwsec-sanitize-svg.html) |
| defusedxml | 0.7.1 (PyPI) — XML'ni entity hujumlarisiz o'qish | `pip index versions` |
| Grafiklar | recharts 3.11.3, chart.js 4.6.3 (npm). Bitta chiziqli grafik (gzip, React'siz): Recharts ~119 kB, react-chartjs-2 ~55 kB (2026-11-18 o'lchov) | `npm view`; [o'lchov va taqqoslash](https://blog.logrocket.com/top-5-react-chart-libraries/), [recharts](https://github.com/recharts/recharts) |
| Next.js | 16.5.3 (npm) — `frontend/` bilan bir xil major | `npm view next version` |

### 10.2 Taqqoslash va tavsiya (mening fikrim)
| Savol | Variantlar | Tavsiya | Nega |
|---|---|---|---|
| 2FA | django-otp (model, middleware, tiklash kodlari tayyor) / pyotp (faqat algoritm, qolganini o'zimiz) | **django-otp 1.8.1** | Sessiyani "tasdiqlangan" deb belgilash va tiklash kodlari — xavfsizlik kodi; o'zimiz yozganimizdan sinalgani yaxshi |
| Fayl saqlash | Railway Volume (oddiy, lekin bitta xizmatga bog'langan, deployda uzilish) / Cloudflare R2 + django-storages (bepul 10 GB, egress bepul, sayt ham URL bilan oladi) | **Lokalda Docker volume; deploy uchun R2** (#46 javobigacha) | Sayt (Vercel) va backend (Railway) alohida: fayl ikkalasiga ham URL orqali kerak |
| SVG reja | Qabul qilmaslik / PNG ga aylantirish / ruxsat ro'yxati bilan tozalash | **Tozalash** (defusedxml + o'zimizning ruxsat ro'yxati) | TZ 6: zonalar SVG poligon bo'lishi shart — PNG bo'lsa zona bosilmaydi |
| Grafiklar | Recharts / Chart.js / o'zimiz SVG bilan | **Stage 13 da dataviz skill bo'yicha hal qilinadi**; kichik ehtiyoj (chiziq, ustun) uchun o'zimiz SVG yoki Chart.js | Admin ichki ilova — hajm muhim emas, lekin qo'shimcha paket kamroq bo'lsa yaxshi |

### 10.3 Hali tekshirilmagan
- django-otp 1.8.x changelog'ining o'zi (1.7.5 gacha o'qildi) — Stage 12 boshida o'qiladi.
- Impeccable va frontend-design skill'lari bu sessiyada o'rnatilmagan; o'rniga design-system, design-critique, accessibility-review, ux-copy, dataviz ishlatiladi.
- Haqiqiy xodimlar bilan intervyu yo'q (PRD §16): birinchi demo'dan keyin 2–3 xodimga moderatsiya va do'kon tahririni sinatish tavsiya qilinadi.

## 11. Hosting narxlari rasmiy sahifalardan qayta tekshirildi (2026-12-19)
Hammasi rasmiy sahifalardan, 2026-12-19 da o'qilgan (6-bo'limdagi "rasmiy narx sahifalari" bandi shu bilan yopiladi).
- **Vercel Hobby** ([pricing](https://vercel.com/pricing), [docs/plans/hobby](https://vercel.com/docs/plans/hobby), [fair-use](https://vercel.com/docs/limits/fair-use-guidelines)): $0. Oyiga 1 000 000 funksiya chaqiruvi, 100 GB trafik, 5 000 rasm optimizatsiyasi, 4 soat Active CPU. Qo'shimcha sotib olib bo'lmaydi: limit oshsa loyiha 30 kungacha to'xtaydi. **Tijoriy foydalanish:** o'qilgan sahifalarda aytilmagan, ToS ([vercel.com/legal/terms](https://vercel.com/legal/terms)) avtomatik yuklanmadi — dasturchi qo'lda o'qishi kerak (OPEN_QUESTIONS #19 ochiq qoladi).
- **Railway** ([pricing](https://railway.com/pricing), [plans](https://docs.railway.com/reference/pricing/plans)): Trial $5 bir martalik, 30 kun, kartasiz. Free $0, oyiga $5 kredit; 5–10 daqiqa chiqish trafigi bo'lmasa servis uxlaydi; 1 vCPU / 0.5 GB, 3 servis; volume 0.5 GB. Hobby $5/oy ($5 foydalanish ichida), volume 5 GB.
- **Neon Free** ([pricing](https://neon.com/pricing)): $0, doimiy; 1 GB / loyiha, 100 CU-soat / oy, 5 GB egress; 5 daqiqa harakatsizlikda to'xtaydi (o'chirib bo'lmaydi), "bir necha yuz ms" da uyg'onadi.
- **Cloudflare R2** ([pricing](https://developers.cloudflare.com/r2/pricing/)): 10 GB saqlash, 1 mln A-klass, 10 mln B-klass so'rov / oy bepul, egress bepul. 2027-01-01 dan Standard narxi $0.015 → $0.0185 / GB-oy.
- **Mening fikrim (fakt emas):** Railway Free'dagi uxlash va 0.5 GB volume portfolio demosi uchun yetadi, lekin birinchi so'rov sekin bo'ladi; yuklangan fayllar uchun R2 (OPEN_QUESTIONS #46) volume'dan ishonchliroq.
