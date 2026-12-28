# PRD — Product Requirements Document

> Faza 1 da birinchi versiya (nima va nega), Faza 3 da batafsil versiya.
> Stakeholder hal qilishi kerak bo'lgan savollar → `OPEN_QUESTIONS.md` (havola: `Q#`). Taxminlar **ASSUMPTION** deb belgilanadi.
> Manba belgilari: **O1/O2/O3** = 1/2/3-ovozli xabar, **TZ** = buyurtmachi TZ si, **DEV** = dasturchi qarori, **AI** = tahlildan kelib chiqqan taklif.

- **Versiya:** 0.5 · **Sana:** 2026-12-23 · **Holat:** qurilgan va jonli (1.13.3); talablar bajarilishi 17-bo'limda
- **Loyiha:** "Asadbek" savdo markazi onlayn portali. "Asadbek" demo nomi; haqiqiy nom buyurtmachi materialidan olib tashlangan (DEV)
- **Tarix:** 0.1: birinchi variant · 0.2: qabul mezonlari, ma'lumotlar modeli, biznes qoidalar, demo ma'lumot, kesim chizig'i, kuzatuv jadvali qo'shildi; F9 va "Do'kon" roli aniqlashtirildi
  · 0.3: ikki til (uz + ru) Must bo'ldi (mijoz talabi, dasturchi tasdiqladi); demo nomlar keyin mijoz talabiga moslab almashtiriladi
  · 0.4: demo 3 qavat va ~24 do'kon (dasturchi qarori: qavatdan qavatga o'tishni ko'rsatish kerak); Faza 3 qarorlari: ISR, admin login/parol, dizayn yo'nalishi tanlanadi
  · 0.5: bot, kabinet, analitika, rollar, 2FA qurilgani uchun eskirgan joylar tuzatildi; 17-bo'lim (audit) qo'shildi

## 1. Muammo
Katta savdo markazida xaridor kerakli do'kon, uning qavati va joriy aksiyalarni oldindan bilolmaydi. Markazning raqamli vitrinasi va navigatsiyasi yo'q; markaz o'zining "darajasini" onlayn ko'rsata olmaydi (O1).
- **Kim:** markazga kelgan va kelmoqchi xaridorlar; markaz marketingi va rahbariyati.
- **Hozirgi yechim:** materiallarda aytilmagan. **ASSUMPTION:** xaridor joyida so'raydi, ijtimoiy tarmoq/xaritalardan qidiradi, do'konlar ma'lumotni o'zicha tarqatadi.
- **Nega endi:** "hozir hamma onlayn bo'lib ketyapti" (O1); TZ da Telegram va mobil internet ustuvorligi qayd etilgan.

## 2. Maqsad va muvaffaqiyat mezonlari
**Maqsad:** xaridorni kerakli do'konga tez yo'naltirish, aksiyalardan xabardor qilish, markazning zamonaviy obrazini yaratish va keyingi bosqichlarga (bot, kabinet, marketplace) poydevor qo'yish.

**Demo (MVP) muvaffaqiyat mezonlari.** Qiymatlar **ASSUMPTION**, chunki buyurtmachi raqam bermagan; tekshirish usuli bilan:
| # | Mezon | Maqsad | Qanday tekshiramiz |
|---|---|---|---|
| M1 | Do'konni topish tezligi | Yangi foydalanuvchi telefonda berilgan do'konni ≤ 30 soniyada va ≤ 3 bosishda topadi | 3–5 kishi bilan qo'l bilan test |
| M2 | Xarita to'g'riligi | Barcha demo do'konlar (100%) xaritada to'g'ri qavat va zonada ko'rinadi, noto'g'ri do'kon chiqmaydi | Avtomatik test + qo'lda tekshiruv |
| M3 | Aksiya muddati | Muddati o'tgan aksiya ommaviy sahifalarda 0 marta ko'rinadi | Avtomatik test (vaqt o'zgartirilib) |
| M4 | Mobil sifat | Mobil Lighthouse Performance ≥ 80 (TZ); 360 px da gorizontal skroll yo'q | Lighthouse, brauzer qurilma rejimi |
| M5 | Kontent to'liqligi | Demo do'konlarning 100% ida nom, kategoriya, qavat, zona, telefon bor | Admin paneldagi hisobot yoki skript |

### Mezonlarni o'lchash (2026-12-19, lokal, deploydan oldin)

**M4 — mobil Lighthouse (o'lchandi).** Lighthouse 12.8.2, `--form-factor=mobile`, standart simulyatsiya (sekin 4G, CPU sekinlashtirilgan). Frontend'ning **production build**i (Dockerfile `prod` bosqichi) loyiha Docker tarmog'ida ishga tushirildi; Lighthouse va Chromium vaqtinchalik konteynerda. Har sahifa 3 marta, jadvalda mediana (qavsda 3 ta o'lchov). Kod: commit `41cd436`, demo ma'lumot.

| Sahifa | Performance | Accessibility | Best practices | SEO | LCP | TBT | CLS |
|---|---|---|---|---|---|---|---|
| `/uz` | **89** (81, 89, 91) | 100 | 76 | 100 | 3.4 s | 188 ms | 0 |
| `/uz/stores` | **85** (90, 85, 77) | 100 | 76 | 100 | 3.6 s | 257 ms | 0.026 |
| `/uz/stores/bahor-beauty` | **88** (88, 89, 81) | 100 | 76 | 100 | 3.4 s | 214 ms | 0 |
| `/uz/map` | **90** (94, 89, 90) | 100 | 76 | 100 | 3.6 s | 108 ms | 0.047 |
| `/uz/promotions` | **90** (88, 94, 90) | 100 | 76 | 100 | 3.4 s | 142 ms | 0 |
| `/uz/about` | **89** (89, 87, 89) | 100 | 76 | 100 | 3.4 s | 171 ms | 0 |

- Natija: 6 sahifaning hammasida mediana ≥ 80 — M4 lokal o'lchovda bajarildi. Bitta o'lchov 77 gacha tushdi (`/uz/stores`), ya'ni chegara yaqin: LCP 3.4–3.6 s (yaxshi chegara 2.5 s), LCP elementi bosh sahifada hero matni.
- Best practices 76 sababi: HTTPS yo'q (2 audit, lokal `http` ga xos, deployda yo'qoladi) va `/favicon.ico` 404. Favicon keyin tuzatildi (`app/icon.svg`, commit `2ceae9f`); qayta o'lchanmadi.
- Cheklov: bu haqiqiy tarmoq va CDN emas. Jonli URL da qayta o'lchash TODOS da qoldi. `/uz/3d` o'lchanmadi.

**M4 — jonli sayt (o'lchandi, 2026-12-22, versiya 1.13.0).** Google PageSpeed Insights (pagespeed.web.dev), mobil, Lighthouse 13.9.0, `https://www.mallportal.uz`. Har sahifa 1 marta, 3D 2 marta; mediana emas. Lokal jadval bilan to'g'ridan-to'g'ri solishtirmang: Lighthouse versiyasi va mashina boshqa.

| Sahifa | Performance | Accessibility | Best practices | SEO | LCP | TBT | CLS |
|---|---|---|---|---|---|---|---|
| `/uz` | **99** | 100 | 100 | 100 | 1.5 s | 20 ms | 0 |
| `/uz/stores` | **100** | 100 | 100 | 100 | 0.9 s | 0 ms | 0.026 |
| `/uz/stores/bahor-beauty` | **99** | 100 | 100 | 100 | 1.5 s | 0 ms | 0 |
| `/uz/map` | **100** | 100 | 100 | 100 | 0.9 s | 40 ms | 0.047 |
| `/uz/promotions` | **99** | 100 | 100 | 100 | 2.0 s | 40 ms | 0 |
| `/uz/about` | **100** | 100 | 100 | 100 | 0.9 s | 0 ms | 0 |
| `/uz/3d` | **48** (48, 48) | 100 | 100 | 100 | 2.9 s | 16.9 s | 0.177 |

- Natija: 6 asosiy sahifa ≥ 80, **3D sahifa yetmaydi**. Sababi aniqlanmagan: asosiy oqim 23.5 s band. TAXMIN: Google mashinasida videokarta yo'q va 3D protsessorda chizilgan; haqiqiy telefonda tekshirish kerak.
- **3D: sabab topildi va tuzatildi (2026-12-23, 1.13.1; jonli saytda hali qayta o'lchanmagan).** Yuqoridagi taxmin lokal takrorlandi: videokartasiz sahifa 3 sifat bosqichini ~15 s sinab, keyin ro'yxatga o'tgan (CLS aynan 0.177). Bloklash vaqti (CPU 4x sekin, bittadan o'lchov, Lighthouse emas): videokartasiz 3832 → 311 ms, videokarta bilan 2232 va 2618 → 1267 ms. Diqqat: videokartasiz mashinada endi 3D emas, ro'yxat ko'rsatiladi, ya'ni yangi Lighthouse bali 3D chizish tezligini bildirmaydi; u haqiqiy telefonda tekshiriladi.

**M4 — yangi dizayn (o'lchandi, 2026-12-29, lokal production build).** Lighthouse 12.8.2, mobil, demo ma'lumot, har sahifa 3 mart, jadvalda mediana. "Avval" — `main` (`dc094cb`), o'sha kuni, o'sha kompyuterda. Accessibility 100, SEO 100; Best practices 79: faqat lokal `http` sababli ikki audit.

| Sahifa | Avval | Yangi | LCP (yangi) | CLS (yangi) |
|---|---|---|---|---|
| `/uz` | 96 | **98** | 2.4 s | 0.001 |
| `/ru` | 96 | **96** | 2.7 s | 0.001 |
| `/uz/stores` | 98 | **99** | 1.7 s | 0 |
| `/uz/map` | 99 | **98** | 2.2 s | 0 |
| `/uz/stores/bahor-beauty` | o'lchanmadi | **100** | 1.7 s | 0 |
| `/uz/promotions` | o'lchanmadi | **99** | 2.2 s | 0.011 |
| `/uz/about` | o'lchanmadi | **99** | 1.7 s | 0 |

`/uz/3d` bu safar o'lchanmadi. Jonli sayt deploydan keyin o'lchanadi.
- Chiqarib tashlangan o'lchov: 5 sahifa bir vaqtda o'lchanganda `/uz/stores` CSS'siz, yarim yuklangan holda baholandi (90; `robots.txt` "Timed out"). `/uz/promotions` va `/uz/about` ham shu to'plamdan edi. Uchalasi bittalab qayta o'lchandi, jadvalda o'shalar.
- **`/uz/3d` qayta o'lchandi (2026-12-23 11:48, 1.13.1):** Performance **100**, qolganlari 100, LCP 0.9 s, TBT 30 ms, CLS 0 (bitta o'lchov). Bu o'lchovda 3D emas, ro'yxat ko'rsatiladi (yuqoridagi diqqatga qarang).

**Ekran o'qigich (qisman tekshirildi).** Haqiqiy ekran o'qigich (NVDA, TalkBack) bilan sinov **qilinmadi**: buning uchun odam ovozni eshitishi kerak. Brauzerda (375 px) tekshirilgani: 5 sahifada (`/uz`, `/uz/stores`, do'kon sahifasi, `/uz/map`, `/uz/promotions`) `lang="uz"`, sahifa nomi, bitta `h1`, landmark'lar (header, nav, main, footer, qidiruv formasi), `alt`siz rasm 0, nomsiz tugma/havola/maydon 0; xaritada SVG `role="group"` va nomi bor, `aria-live` holat bor. Klaviatura: birinchi Tab — "Asosiy mazmunga oʻtish" (ko'rinadigan 2.4 px fokus chizig'i), Enter fokusni `main` ga o'tkazadi, keyingi Tab — qidiruv maydoni. Qolgani: dasturchi NVDA (Windows, bepul) yoki TalkBack bilan quyidagi M1 vazifalarini ko'zni yumib bajarib, qiyin joylarni yozadi.

**M1 — do'kon topish sinovi (protokol tayyor, sinov o'tkazilmagan).** Buni faqat haqiqiy odamlar bilan o'tkazish mumkin; natija to'qib yozilmaydi.
- Qatnashchilar: 3–5 kishi, saytni avval ko'rmagan, o'z telefonida. Sinovchi faqat vazifani o'qiydi, yordam bermaydi.
- Boshlanish: bosh sahifa (`/uz`) ochiq. Vaqt vazifa o'qilgach boshlanadi, do'kon kartochkasi ochilib, qavati aytilganda to'xtaydi. Bosish = ekranga har bir tegish (skroll va matn yozish sanalmaydi, alohida belgilanadi).
- Vazifalar: 1) "Bahor Tech do'koni qaysi qavatda?" 2) "Kosmetika do'konlaridan birini toping va telefon raqamini ayting." 3) "Hozir qaysi aksiyalar bor? Bittasining do'konini oching."
- Muvaffaqiyat: vazifa ≤ 30 s va ≤ 3 bosishda bajarilsa. M1 bajarildi = qatnashchilarning kamida 80% ida 1-vazifa muvaffaqiyatli.
- Oldindan o'z tekshiruvim (odam sinovi emas): 375 px da 1-vazifa — qidiruv maydoniga tegish, yozish, "Qidirish", natijaga tegish = 3 bosish + 1 skroll. Kuzatuv: natija bino kartochkalari va filtr ostida, birinchi ekrandan pastda qoladi — sinovda shu joyni kuzating.

| # | Sana | Telefon | Vazifa | Vaqt (s) | Bosish | Muvaffaqiyat | Izoh (qayerda qiynaldi) |
|---|---|---|---|---|---|---|---|
| 1 | | | | | | | |
| 2 | | | | | | | |
| 3 | | | | | | | |

**Keyingi bosqich KPI lari (TZ, hozir o'lchanmaydi):** qidiruv → kartochka, kartochka → aloqa bosishi, aksiya ko'rishlari, QR o'tishlari. Sayt ko'rishlari real tashrif sifatida sanalmaydi (TZ).

## 3. Foydalanuvchilar (personas)
| Rol | Kim | Asosiy ehtiyoj | MVP da |
|---|---|---|---|
| Xaridor | Markazga kelgan yoki kelmoqchi, asosan telefonda, ro'yxatdan o'tmaydi | Do'kon, qavat, aksiyani tez topish; do'kon bilan bog'lanish | Ha |
| Superadmin | Markaz IT/rahbar xodimi | Hamma narsa, rollar, foydalanuvchilar (dasturchi jadvali 2026-12-18) | Ha (1.3.0) |
| Kontent-menejer | Markaz marketing xodimi | Do'kon, aksiya, kontentni kiritish; ijarachi o'zgarishlarini tasdiqlash; rollarsiz | Ha (1.3.0) |
| Do'kon (ijarachi) | Do'kon egasi yoki menejeri | Faqat o'z do'koni: kontakt, tovar, narx, aksiya (Mini App kabineti va bot) | Ha (1.3.0; Mini App 1.10.0) |
| Rahbariyat | Direktor | Zamonaviy ko'rinish; keyin hisobotlar | Faqat natijani ko'radi |
| Analitik | Hisobot ko'ruvchi | Faqat hisobotlarni ko'radi: kun/hafta/oy (TZ) | Ha (1.4.0) |

## 4. Foydalanish ssenariylari va qabul mezonlari
| ID | Ssenariy (men ... sifatida ... chunki ...) | Qabul mezoni |
|---|---|---|
| U1 | Xaridor sifatida kategoriya (masalan poyabzal) bo'yicha do'konlar ro'yxatini ko'rmoqchiman, chunki qayerdaligini bilmayman (O1) | Kategoriya tanlansa faqat shu kategoriya do'konlari chiqadi; natijadagi har bir do'konda "Xaritada ko'rish" bor |
| U2 | Xaridor sifatida do'kon nomini yozib qidirmoqchiman (O1, TZ) | Nomning bir qismi yoki kichik xato bilan ham do'kon topiladi; natija bo'lmasa tushunarli xabar va kategoriya takliflari chiqadi |
| U3 | Xaridor sifatida do'konni bossam xaritada qavat va joy qizil belgi bilan ochilsin (O1) | Do'kon tanlanganda to'g'ri qavat avtomatik ochiladi, zona ajratiladi, telefonda bosish va masshtab ishlaydi |
| U4 | Xaridor sifatida do'kon kartochkasidan qo'ng'iroq qilmoqchiman yoki Telegramga o'tmoqchiman (O2) | Telefon tugmasi qo'ng'iroq oynasini ochadi; Telegram tugmasi to'g'ri havolaga olib boradi; bo'sh maydonlar ko'rsatilmaydi |
| U5 | Xaridor sifatida joriy aksiyalarni va qaysi do'konga tegishliligini ko'rmoqchiman (O2) | Faqat faol aksiyalar chiqadi; har birida muddat, shart va do'kon havolasi bor |
| U6 | Xaridor sifatida bosh sahifadan ish vaqti, manzil va aloqani 2–3 bosishda topmoqchiman (TZ) | Bosh sahifada yoki bir bosishda ochiladi |
| U7 | Admin sifatida do'kon, qavat, aksiya va kontentni qo'shmoqchiman va o'zgartirmoqchiman (TZ) | Faqat kirgan admin o'zgartira oladi; har o'zgarish jurnalda (kim, qachon, nima) yoziladi |
| U8 | Admin sifatida do'kon yuborgan yangi tovarni tasdiqlamoqchiman (DEV) | Tasdiqlanmagan tovar ommaviy sahifada ko'rinmaydi; tasdiqlangach chop etiladi. Bajarildi (panel moderatsiyasi) |
| U9 | Do'kon sifatida narxni o'zim belgilamoqchiman (DEV) | Narx o'zgarishi tasdiqsiz kuchga kiradi. Bajarildi (bot, Mini App) |

## 5. Funksional talablar
Muhimlik: **Must** = demo ishlashi uchun shart; **Should** = vaqt bo'lsa; **Could** = ixtiyoriy; **Later** = keyingi bosqich.
| ID | Talab | Muhimlik | Manba | Ssenariy |
|---|---|---|---|---|
| F1 | Bosh sahifa: banner, qidiruv, ish vaqti, manzil, aloqa, joriy aksiyalar | Must | O1, O2, TZ | U5, U6 |
| F2 | Do'konlar katalogi: nom, kategoriya, qavat bo'yicha qidiruv va filtr; natija xaritaga bog'langan | Must | O1, TZ | U1, U2 |
| F3 | Qavatlar bo'yicha interaktiv xarita: qavat tanlash, do'kon zonasini ajratish, masshtab; telefonda bosiladi | Must | O1, TZ | U3 |
| F4 | Do'kon kartochkasi: nom, qavat, joy, tovar turlari, tavsif, foto, ish vaqti, telefon, Telegram | Must | O1, O2, TZ | U3, U4 |
| F5 | Aksiyalar bo'limi: sarlavha, shart, muddat, do'kon, banner; muddati o'tgani avtomatik yashiriladi | Must | O2, TZ | U5 |
| F6 | Admin panel: kirish, do'kon / kategoriya / qavat / aksiya / kontent boshqaruvi, o'zgarishlar jurnali | Must | TZ | U7 |
| F7 | Demo ma'lumot: o'ylab topilgan 3 qavat va ~24 do'kon, kategoriyalar, 3–5 aksiya | Must | DEV | M2, M5 |
| F8 | Moslashuvchan (responsive) dizayn: telefon, planshet, kompyuter; minimalistik va premium ko'rinish | Must | O2, O3, TZ | M4 |
| F9 | O'zbek (lotin) interfeysi | Must | TZ | — |
| F10 | Rus tili interfeysi va tilni almashtirish (barcha ommaviy sahifalar va kontent maydonlari ikki tilda) | Must | TZ, DEV | (Q11) |
| F11 | Kirill alifbosida qidiruv (o'zbek) | Could | TZ | (Q11) |
| F12 | Aksiyani do'kon kartochkasida ham ko'rsatish | Should | AI | U5 |
| F13 | CSV/Excel orqali do'konlarni ommaviy yuklash | Could | TZ | U7 |
| F14 | SEO asoslari: meta-teglar, sitemap, alohida URL har do'kon uchun | Should | TZ | — |
| F15 | Foto galereya va dron video bo'limi | Could | O2, TZ | (Q2) |
| F16 | Tovarlar katalogi: tovar, narx; narxni do'kon o'zi belgilaydi, yangi tovarni admin tasdiqlaydi | Later | O1, O2, DEV | U8, U9 |
| F17 | Ijarachi kabineti (do'kon faqat o'z ma'lumotini o'zgartiradi) — Telegram Mini App ichida, parolsiz (1.10.0 gacha admin ichida edi) | Must (dasturchi 2026-12-18, 2026-12-22) | O2, TZ 5 | U9 |
| F18 | Telegram bot (qidiruv, aksiya, xarita, aloqa, til) va Mini App | Must (bot va Mini App xaridor qismi, 2026-12-17 dasturchi qarori; TZ 3, 4, 6) | O2, TZ | U8, U9 |
| F19 | Analitika va KPI hisobotlari (qidiruv, kartochka, aloqa, aksiya; kun/hafta/oy) | Must (dasturchi 2026-12-18) | TZ 3, 8 | — |
| F20 | 3D do'kon tanlash konsepti (sintetik demo, `/3d`): majmua → bino → qavat → do'kon, ro'yxat fallback bilan. **Taklif**, buyurtmachi talabi emas | Could | DEV | U3, U4 |

## 6. Nofunksional talablar
| Soha | Talab | Manba |
|---|---|---|
| Qurilmalar | 360 px dan boshlab telefon, planshet, kompyuter; asosiy brauzerlar | O2, TZ |
| Tezlik | Mobil Lighthouse Performance ≥ 80; rasmlar siqilgan, lazy loading | TZ |
| Foydalanish | Ro'yxatdan o'tmasdan; asosiy ma'lumotga 2–3 bosishda; ko'zni chalg'itmaydigan, minimalistik | O3, TZ |
| Tillar | O'zbek (lotin) va rus ikkalasi Must (mijoz talabi); kirill qidiruvi Could | TZ, DEV |
| SEO | Server tomonida ko'rinadigan sahifalar, sitemap, meta-teglar | TZ |
| Xavfsizlik | HTTPS; admin kirishi parol bilan; kiritilgan ma'lumotni tekshirish; rate limiting; maxfiy kalitlar kodda emas (AGENTS.md); rollar va majburiy 2FA (1.3.0 dan) | TZ, AGENTS |
| Accessibility | Klaviatura bilan boshqarish, rang kontrasti, rasmlarga alt-matn; xarita faqat rangga tayanmaydi (ro'yxat variant ham bor) | TZ, AI |
| Ishonchlilik | Zaxira nusxa va tiklash tartibi hujjatda (Faza 5); uptime 99.5% (TZ) hozircha maqsad, kafolat emas | TZ |
| Maxfiylik | Xaridordan ma'lumot yig'ilmaydi; ko'rsatiladigan telefon/Telegram do'konning ish aloqasi (Q12) | TZ |

## 7. Doiradan tashqari (Out of scope) va nega
| Nima | Nega | Qachon qaytamiz |
|---|---|---|
| Saytda tovarlar katalogi (F16). Bot, Mini App, kabinet va narx boshqaruvi (F17, F18) qurildi | TZ ning 2-bosqichi | 2-bosqich |
| Marketplace, buyurtma, to'lov (Click/Payme), yetkazib berish | To'lov uchun yuridik shaxs/YTT kerak; iqtisodi tasdiqlanmagan (TZ) | Buyurtmachi yuridik tomonni hal qilgach (Q5) |
| Loyalty, CRM/POS, QR navigatsiya, tadbirlar | TZ ning 2–3 bosqichi | 2–3 bosqich |
| Haqiqiy reja va tarkib | Berilmagan; demo ma'lumot ishlatiladi | Buyurtmachi bergach (Q1, Q2) |

## 8. Ekranlar / sahifalar ro'yxati
| Sahifa | Asosiy elementlar |
|---|---|
| Bosh sahifa | Banner, qidiruv maydoni, kategoriyalar, joriy aksiyalar, ish vaqti, manzil, aloqa |
| Do'konlar | Qidiruv, filtrlar (kategoriya, qavat), natijalar ro'yxati, "Xaritada ko'rish" |
| Xarita | Qavat almashtirgich, SVG plan, do'kon belgilanishi, masshtab, tanlangan do'kon kartochkasi |
| Do'kon kartochkasi | Nom, qavat/joy, tavsif, tovar turlari, foto, ish vaqti, telefon, Telegram, aksiyalari, "Xaritada ko'rish" |
| Aksiyalar | Faol aksiyalar ro'yxati, aksiya tafsiloti |
| Biz haqimizda / aloqa | Markaz haqida, manzil, ish vaqti, aloqa, (keyin: foto/video) |
| Admin | Kirish, do'konlar, kategoriyalar, qavatlar va zonalar, aksiyalar, kontent, o'zgarishlar jurnali |

## 9. Ma'lumotlar modeli (biznes darajasida, texnologiyasiz)
| Obyekt | Asosiy maydonlar | Eslatma |
|---|---|---|
| Qavat | nom/raqam, reja (SVG), tartib | Demo: 3 qavat |
| Zona (xarita joyi) | qavat, shakl, do'kon | Har zona 0 yoki 1 do'kon; bo'sh zona "ijaraga" bo'lishi mumkin (ASSUMPTION) |
| Kategoriya | nomi (uz, ru) | Erkaklar, ayollar, bolalar kiyimi, poyabzal, kosmetika va boshqalar (O1) |
| Do'kon | nom, kategoriyalar, zona, tavsif, tovar turlari, telefon, Telegram, ish vaqti, foto, holat | Bitta do'kon bir nechta kategoriyada bo'lishi mumkin (ASSUMPTION) |
| Aksiya | sarlavha, shart, boshlanish va tugash sanasi, do'kon yoki markaz, banner | Holat sanadan hisoblanadi |
| Tovar (Later) | nom, narx, do'kon, holat | Narxni do'kon belgilaydi |
| Admin foydalanuvchi | login, rol (Superadmin, Kontent-menejer, Analitik, Ijarachi), ijarachi uchun do'kon | 1.3.0 |
| Hodisa (analitika) | turi, kanal, til, do'kon, qidiruv so'zi, natijalar soni, aloqa turi, vaqt | Shaxsiy ma'lumot yo'q |
| Jurnal yozuvi | kim, qachon, nima o'zgardi | O'chirilmaydi |

## 10. Biznes qoidalar
1. **Narx:** do'kon o'z tovari narxini o'zi belgilaydi, tasdiqsiz (DEV, Q9). Kabinet bo'lmagani uchun MVP da narxlar yo'q.
2. **Yangi tovar:** saytga chiqishdan oldin admin tasdiqlaydi (DEV). Holatlar: qoralama → tasdiq kutilmoqda → chop etilgan / rad etilgan.
3. **Aksiya:** boshlanish sanasidan oldin ko'rinmaydi, tugash sanasidan keyin avtomatik yashiriladi (TZ). Vaqt zonasi: Toshkent (ASSUMPTION).
4. **Do'kon ma'lumoti:** tasdiqlanmagan ma'lumot ommaga chiqmaydi (TZ). Bo'sh maydon sahifada ko'rsatilmaydi.
5. **Xarita:** har do'kon aniq bir zonaga bog'langan; zonasi yo'q do'kon xaritada belgilanmaydi, lekin ro'yxatda ko'rinadi.
6. **Jurnal:** admin o'zgarishlari yoziladi va o'chirilmaydi (TZ).

## 11. Demo ma'lumot talabi (F7)
- 3 qavat, ~24 o'ylab topilgan do'kon (haqiqiy brend nomlari ishlatilmaydi, nomga da'vo xavfi uchun) (AI). Nomlar vaqtincha: mijoz talabiga moslab keyin almashtiriladi (DEV), shuning uchun nom va tarkib kodda emas, ma'lumotlar fayli/bazasida turadi.
- Barcha asosiy kategoriyalar kamida bittadan do'konga ega; bitta do'kon ikki kategoriyada; kamida bitta zona bo'sh.
- 3–5 aksiya: faol, boshlanmagan va muddati o'tgan holatlar (M3 ni tekshirish uchun).
- Rasmlar: bepul/o'zimiz yaratgan placeholder; hujjatlarda demo ekanligi aytiladi. TZ pilot uchun 10–15 do'kon va 1 qavat tavsiya qiladi; biz 3 qavat olamiz, chunki qavatdan qavatga o'tishni ko'rsatib bera olishimiz kerak (dasturchi qarori).

## 12. Reja: 1–2 hafta ichida nima va qaysi tartibda
Kesim chizig'i (vaqt yetmasa pastdan tashlanadi):
1. **Birinchi:** F7 demo ma'lumot, F2 katalog, F4 kartochka, F3 xarita (eng xavfli qism: SVG, erta boshlanadi).
2. **Keyin:** F5 aksiyalar, F1 bosh sahifa, F6 admin, F8 dizayn silliqlash, F9, F10 (ikki til birinchi kundan ma'lumot modeliga kiritiladi, keyin qo'shish qimmat).
3. **Vaqt qolsa:** F12, F14, F13, F15.
4. **Keyingi bosqich:** F16. (F17–F19 keyin Must bo'ldi va qurildi.)
Aniq bosqichlar va versiyalar Faza 3 da (`STAGES.md`).

## 13. Texnik yo'nalish (Faza 3 da to'ldiriladi)
Batafsil: `ARCHITECTURE.md`, `decisions.md`. Dasturchi Python backend dasturchi (DEV). Dasturchi qarori (2026-12-15): frontend Next.js, deploy Vercel (frontend), Railway (backend), Neon (baza); backend Django + DRF (OPEN_QUESTIONS #21, hal qilindi). Batafsil: `decisions.md`, `RESEARCH.md` 8-bo'lim.

## 14. Xavf va taxminlar
| # | Xavf yoki taxmin | Ta'sir | Qarshi chora / holat |
|---|---|---|---|
| R1 | TZ hajmi (8–13 hafta) muddatga (1–2 hafta) sig'maydi | Yuqori | Doira qisqartirilgan (decisions.md), kesim chizig'i (12-bo'lim) |
| R2 | SVG xarita ishlab chiqish qiyin; frontend/SVG dasturchi uchun yangi | Yuqori | Birinchi stageda prototip; Faza 2 da yondashuvlarni tadqiq qilish |
| R3 | Haqiqiy reja, do'kon ro'yxati, foto yo'q (Q1, Q2) | O'rta | Demo ma'lumot; hujjatda ochiq aytiladi |
| R4 | Transkripsiya xatolari talqinni buzishi mumkin (Q6, Q7) | O'rta | Talqinlar ASSUMPTION; buyurtmachiga savol ro'yxatda |
| R5 | MVP talqini (Q8) noto'g'ri bo'lishi mumkin: buyurtmachi bot ni birinchi istasa | O'rta | Dasturchi tasdiqlagan; Faza 3 da qayta ko'rib chiqiladi |
| R6 | Narx javobgarligi va yuridik qoidalar noaniq (Q9, Q12) | O'rta | Do'kon javobgar deb taxmin; yuristga tekshirish keyinchalik |
| R7 | Ikki tilda kontent: hamma matn ikki marta kiritiladi, tarjima sifati; kirill qidiruvi | O'rta | Ma'lumot modelida har matn maydoni uz/ru; demo tarjimalar sodda; kirill Could |

## 15. Lug'at
- **MVP:** birinchi ishlaydigan, kichik lekin to'liq versiya.
- **Zona:** xaritadagi bitta do'kon joyi (SVG shakli).
- **Aksiya:** markaz yoki do'kon e'lon qilgan muddatli chegirma yoki taklif.
- **Ijarachi / do'kon:** markazda joy ijaraga olgan biznes.
- **Demo ma'lumot:** o'ylab topilgan, haqiqiy bo'lmagan ma'lumot.

## 16. Xodimlar admin paneli (`admin/`, reja 2026-12-18)

Manba: dasturchi topshirig'i 2026-12-18 (modullar 1–10, rollar, xavfsizlik), TZ 3, 5, 6, 7, 8, dasturchi rollar jadvali 2026-12-18. Haqiqiy xodimlar bilan intervyu o'tkazilmagan: quyidagi vazifalar hujjatlardan olingan, qolgani **ASSUMPTION**.

### 16.1 Rollar bo'yicha vazifalar (jobs-to-be-done)

| Rol | Vaziyat → vazifa → natija | Manba |
|---|---|---|
| Superadmin | Yangi xodim kelganda → unga akkaunt va rol beraman → u faqat o'z ishini ko'radi | Rollar jadvali ("rollar, foydalanuvchilar"); TZ 5 |
| Superadmin | Xodim ketganda yoki telefoni yo'qolganda → akkauntni o'chiraman, 2FA ni qayta o'rnataman → eski kirish ishlamaydi | TZ 7 (2FA); A8 |
| Superadmin | Xato ma'lumot chiqqanda → kim, qachon, nimani o'zgartirganini ko'raman → sababini topaman | Topshiriq 10-modul; TZ 7 (audit) |
| Kontent-menejer | Do'kon ochilganda yoki o'zgarganda → kartochkani to'ldiraman va xaritadagi zonaga bog'layman → xaridor to'g'ri joyni topadi | TZ 3 (kartochka admin tahrirlaydi), TZ 6 (zona ↔ store_id); KPI: kontenti to'liq do'konlar |
| Kontent-menejer | Yangi qavat rejasi kelganda → SVG ni yuklayman va zonalarni do'konlarga bog'layman → xarita yangilanadi | Topshiriq 3-modul; TZ 6 |
| Kontent-menejer | Aksiya boshlanganda → muddat, shart, do'kon, banner kiritaman → muddati o'tgach o'zi o'chadi | TZ 3 (aksiyalar: muddat, avtomatik yakunlash) |
| Kontent-menejer | Ijarachi Telegramdan o'zgarish yuborganda → eski va yangi qiymatni solishtiraman, tasdiqlayman yoki sabab bilan rad etaman → tasdiqlanmagan narsa chiqmaydi | TZ 5; topshiriq 5-modul |
| Kontent-menejer | Yangi ijarachi kelganda → do'konga bir martalik taklif havolasini beraman; ketganda bog'lanishni uzaman | Topshiriq 7-modul; TZ 5 |
| Kontent-menejer | Markaz ma'lumoti, banner yoki video o'zgarganda → kontent sahifasida yangilayman | Topshiriq 6-modul; TZ 1 (dron video) |
| Analitik | Har hafta marketingga, har oy direktorga → davr bo'yicha grafik va CSV olaman → hisobot tayyorlayman | TZ 8 (haftalik, oylik hisobot); topshiriq 9-modul |
| Analitik | Qidiruv natija bermasa → topilmagan so'zlarni ko'raman → kontent-menejerga aytaman | TZ 8 (muvaffaqiyatli qidiruv ulushi) |
| Ijarachi (panelga kirmaydi) | Narx, tovar, aksiya o'zgarganda → Telegram botdan yuboraman → tasdiqdan keyin chiqadi | Topshiriq; TZ 5 |

Har kuni ishlatiladi (topshiriq: "kun bo'yi"): eng ko'p takrorlanadigan ishlar — moderatsiya, do'kon va aksiyani tahrirlash. Ular menyuda birinchi turadi va dashboardda kutayotganlar soni ko'rinadi.

### 16.2 Qabul mezonlari (qisqa)
- Har rol faqat 16.1 dagi ruxsatli bo'limlarni ko'radi; ruxsatsiz API so'rov 403 qaytaradi (menyu yashirilgani yetarli emas — test bilan tekshiriladi).
- Parol to'g'ri, lekin TOTP kodi yo'q bo'lsa — hech qaysi `/api/admin/` ma'lumoti berilmaydi.
- Har yozish amalidan keyin audit jurnalida eski → yangi qiymat bor.
- Hamma matn o'zbek va rus tilida; 360 px telefonda gorizontal skroll yo'q; WCAG 2.1 AA.

### 16.3 ASSUMPTION (javob kelguncha shunday qilinadi)
| # | Taxmin | Nega |
|---|---|---|
| A1 | 2FA panelga kiradigan hamma xodim uchun majburiy (OPEN_QUESTIONS #47) | TZ 7 "adminlar uchun 2FA"; rollar ichida ajratilmagan |
| A2 | Ijarachi panelga kira olmaydi. **Hal qilindi 2026-12-18 (dasturchi, #44/#45):** ijarachi Telegram Mini App'ga o'tadi; Django `/admin/` faqat superadmin uchun (2FA bilan). Bajarildi: 1.10.0 | Dasturchi javobi |
| A3 | Dashboard kartalari rolga qarab: analitik — ko'rsatkichlar; kontent-menejer — moderatsiya kutayotganlar va faol aksiyalar (qidiruv/bosish raqamlarisiz) | Rollar jadvali: kontent-menejer hisobot ko'rmaydi |
| A4 | Audit jurnalini superadmin va kontent-menejer ko'radi (kontent-menejerda bugun `view_logentry` bor); analitik ko'rmaydi (#42) | Rollar jadvali |
| A5 | Auditda IP manzil saqlanmaydi | Shaxsiy ma'lumotni kam saqlash; buyurtmachi xohlasa qo'shiladi (OPEN_QUESTIONS #50) |
| A6 | Til URL prefiksi bilan (`/uz`, `/ru`) — ommaviy sayt kabi | Mavjud kod va testlardan qayta foydalanish |
| A7 | Sessiya 8 soat harakatsizlikdan keyin tugaydi | "Kun bo'yi ishlatiladi"; OPEN_QUESTIONS #50 |
| A8 | Foydalanuvchi o'chirilmaydi, faqat nofaol qilinadi (audit va tarix saqlanadi) | TZ 5: tarix saqlanadi |
| A9 | Demo ma'lumot mavjud `seed_demo` dan; admin ekranlarida "DEMO" belgisi | Topshiriq: "soxta ma'lumotni aniq belgila" |

## 17. Talablar auditi (2026-12-23, jonli 1.13.1)

Belgilar: ✅ dalil bilan bajarilgan · ⚠️ qisman · ❌ yo'q. "Jonli" = `mallportal.uz` da tekshirildi, "test" = avtomatik test.

### 17.1 MVP (TZ 3-bo'lim)
| Modul | Holat | Dalil yoki kamchilik |
|---|---|---|
| Bosh sahifa | ⚠️ | Jonli: qidiruv, ish vaqti, manzil, telefon, aksiyalar. Banner funksiyasi bor, lekin jonli bazada banner yo'q (`/api/banners` bo'sh) |
| Katalog | ✅ | Jonli: 60 do'kon, 5 kategoriya; lotin, kirill va xatoli yozuv topiladi. Tovar turi bo'yicha maydon faqat kategoriya nomini takrorlaydi, shuning uchun "krossovka" 0 natija |
| Xarita | ✅ | Jonli: 12 reja, 60 do'konning hammasi o'z bino, qavat va zonasida (M2) |
| Do'kon kartochkasi | ⚠️ | Hamma maydon bor, 60 tasida ham **foto yo'q** (Q2, Q26) |
| Aksiyalar | ✅ | Jonli: 4 ta faol; muddat test bilan |
| Telegram bot | ✅ | TZ menyusining 7 bandi kodda; test; dasturchi haqiqiy Telegramda ko'rgan |
| Admin panel | ✅ | Rollar, jurnal, CSV/Excel import: test |
| Analitika | ✅ | Sahifa ochilishi, qidiruv, kartochka, aloqa bosishi, kun/hafta/oy hisoboti (kod, test) |

M1 ❌ (odamlar bilan sinov o'tkazilmagan) · M2 ✅ · M3 ✅ (test) · M4 ✅ (7 sahifa 99–100; 360 px da 11 manzilda gorizontal skroll 0) · M5 ✅ (60/60).

### 17.2 Xavfsizlik (TZ 7)
| Talab | Holat | Dalil yoki kamchilik |
|---|---|---|
| HTTPS | ✅ | Uchala domen http → https; HSTS 1 soat (hosting yakuniy bo'lguncha, dasturchi qarori) |
| Rollar bo'yicha ruxsat | ✅ | Kirmasdan 10 ta panel manzili 403; rollar testda |
| Adminlar uchun 2FA | ✅ | Kod kiritilmaguncha ma'lumot berilmaydi (test) |
| O'zgarishlar jurnali | ✅ | Eski → yangi qiymat (test) |
| API rate limit | ✅ | To'g'ridan-to'g'ri so'rovda 1.13.2 dan ishlaydi (jonli: 11-urinish 429, soxta manzil yordam bermaydi). Panel orqali limit hamma uchun umumiy edi; 1.13.3 da tuzatildi (jonli tekshirildi 2026-12-23: panel mijozning o'z manzilini sanaydi) |
| Kiritilgan ma'lumotni tekshirish | ✅ | Serializerlar, rasm qayta saqlanadi, SVG ruxsat ro'yxati (test); bot va Mini App soxta so'rovni rad etadi (jonli 401/403) |
| Maxfiy kalitlar | ✅ | Git tarixida qidirilgan andozalar (bot tokeni, baza manzili, API kalitlari) topilmadi |
| Kutubxonalar | ⚠️ | npm: 0. Pillow 13.0.0: CVE-2026-137940, tuzatilgan versiya hali yo'q; faqat `ImageMath` ga tegishli, bizning kod uni ishlatmaydi |
| Maxfiylik siyosati, rozilik, saqlash muddati | ❌ | Matnni buyurtmachi/yurist beradi (Q51, Q35) |
| Kunlik zaxira | ❌ | Neon bepul: faqat 6 soat (Q56) |
| Tiklash sinovi | ⚠️ | Lokal bazada dump → tiklash ishladi (60 do'kon, 5 aksiya mos); production zaxirasidan sinalmagan |
| Xatolar monitoringi | ❌ | Ulanmagan (Q57) |

### 17.3 Mijoz ovozli xabarlari
| So'rov | Holat |
|---|---|
| Kategoriyalar, qavat va qizil belgili xarita, qulay qidiruv, aksiya qaysi do'konda | ✅ |
| Telefon va Telegram orqali aloqa | ✅ (demo raqamlar) |
| Do'kon egasi botdan tovar va narx yuboradi | ✅; lekin **saytda tovarlar ko'rinmaydi** (F16, 2-bosqich) |
| Tovarlar haqida qisqa ma'lumot | ⚠️ faqat kategoriya darajasida |
| Zamonaviy foto va dron video | ❌ buyurtmachi materiali yo'q (Q2, Q26); joyi tayyor |
| Markaz haqida to'liq ma'lumot | ⚠️ "Biz haqimizda" matni jonli bazada bo'sh |

### 17.4 Topshirish (TZ 8, 11)
✅ manba kodi, API sxemasi (Swagger, xodimlarga), tuzilma hujjati, deploy qo'llanma · ❌ panel uchun foydalanuvchi qo'llanmasi, 2 soatlik o'qitish, domen/hosting/repo egaligini buyurtmachiga o'tkazish (Q15), alohida test muhiti.
