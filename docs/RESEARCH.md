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
