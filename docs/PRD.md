# PRD — Product Requirements Document

> Faza 1 da birinchi versiya (nima va nega), Faza 3 da batafsil versiya.
> Stakeholder hal qilishi kerak bo'lgan savollar → `OPEN_QUESTIONS.md`. Taxminlar **ASSUMPTION** deb belgilanadi.

- **Versiya:** 0.1 · **Sana:** 2026-12-15 · **Holat:** draft
- **Loyiha:** "Asadbek" savdo markazi onlayn portali (demo nom, haqiqiy nom buyurtmachi tomonidan olib tashlangan)

## 1. Muammo
Katta savdo markazida xaridor kerakli do'konni, uning qavatini va aksiyalarni oldindan bilolmaydi. Markazning raqamli vitrinasi va navigatsiyasi yo'q. Ma'lumot tarqoq: har bir do'kon o'zicha, markaz esa o'zining "darajasini" onlayn ko'rsata olmaydi.
Hozirgi yechim (TZ va ovozlardan): aniq ko'rsatilmagan. **ASSUMPTION:** xaridor joyida so'raydi yoki ijtimoiy tarmoqdan qidiradi.

## 2. Maqsad va muvaffaqiyat mezonlari
Maqsad: xaridorni kerakli do'konga tez yo'naltirish, aksiyalardan xabardor qilish, markazning zamonaviy obrazini yaratish.
Mezonlar (**ASSUMPTION**, 1–2 hafta demo uchun):
- Xaridor 2–3 bosishda do'kon kartochkasiga yetadi (TZ mezoni).
- Do'kon tanlansa xaritada to'g'ri qavat va joy ko'rinadi, noto'g'ri do'kon chiqmaydi.
- Telefonda (360 px dan) ishlaydi; mobil Lighthouse Performance ≥ 80 (TZ).
- Muddati o'tgan aksiya saytda ko'rinmaydi.

## 3. Foydalanuvchilar (personas)
| Rol | Kim | Asosiy ehtiyoj |
|---|---|---|
| Xaridor | Markazga kelgan yoki kelmoqchi odam, asosan telefonda | Do'konni, qavatini va aksiyani tez topish; ro'yxatdan o'tmasdan |
| Do'kon (ijarachi) | Do'kon egasi/menejeri | Tovar, narx va aksiyani o'zi yangilash (keyingi bosqich) |
| Admin / marketing | Markaz xodimi | Do'konlar, aksiyalar, kontentni boshqarish va tasdiqlash |
| Rahbariyat (buyurtmachi) | Direktor | Markazning zamonaviy ko'rinishi; keyin analitika |

## 4. Asosiy foydalanish ssenariylari (user stories)
- Xaridor sifatida men kategoriya (poyabzal) bo'yicha do'konlar ro'yxatini ko'rmoqchiman, chunki nima kerakligini bilaman, lekin qayerdaligini bilmayman.
- Xaridor sifatida men do'konni bossam xaritada qavat va joy qizil nuqta bilan ko'rinsin, chunki yo'lni topmoqchiman.
- Xaridor sifatida men do'kon kartochkasidan telefon qilmoqchiman yoki Telegramga o'tmoqchiman.
- Xaridor sifatida men joriy aksiyalarni ko'rmoqchiman va qaysi do'konga tegishli ekanini bilmoqchiman.
- Admin sifatida men do'kon, aksiya va tovarlarni qo'shmoqchiman; do'kon yuborgan yangi tovarni tasdiqlamoqchiman.
- Do'kon sifatida men narxni o'zim belgilamoqchiman (keyingi bosqichda).

## 5. Funksional talablar
| ID | Talab | Muhimlik |
|---|---|---|
| F1 | Bosh sahifa: banner, qidiruv, ish vaqti, manzil, aloqa, aksiyalar | Must |
| F2 | Do'konlar katalogi: nom, kategoriya, qavat, kalit so'z bo'yicha qidiruv va filtr | Must |
| F3 | Qavatlar bo'yicha interaktiv xarita (SVG), do'konni belgilash, masshtab | Must |
| F4 | Do'kon kartochkasi: nom, qavat, tovar turlari, foto, ish vaqti, telefon, Telegram | Must |
| F5 | Aksiyalar bo'limi: muddat, shart, do'kon, banner; muddati o'tgani avtomatik yashiriladi | Must |
| F6 | Admin panel: do'kon, qavat, aksiya, kontent boshqaruvi, o'zgarishlar jurnali | Must |
| F7 | Ikki til: o'zbek (lotin) va rus | Should (ASSUMPTION, #11) |
| F8 | Demo ma'lumot (o'ylab topilgan do'konlar, 2 qavat) | Must |
| F9 | Tovarlar katalogi: do'kon narxni o'zi belgilaydi; yangi tovar admin tasdig'idan keyin chiqadi | Could (qoida aniq, amalga oshirish keyin, #9, #10) |
| F10 | Dron video va haqiqiy foto bo'limi | Could (kontent yo'q, #2) |
| F11 | Telegram bot, Mini App, ijarachi kabineti | Keyingi bosqich |
| F12 | Analitika (qidiruv, kartochka, aloqa bosishlari) | Keyingi bosqich |

## 6. Nofunksional talablar
- Mobile-first, 360 px dan; planshet va kompyuterda ham.
- Mobil Lighthouse Performance ≥ 80; tez ochilish (mobil internet).
- Dizayn: minimalistik, premium, ko'zni chalg'itmaydigan (3-ovoz).
- SEO: sahifalar qidiruv tizimlari uchun ochiq.
- Xavfsizlik: HTTPS, admin uchun login, kiritilgan ma'lumotni tekshirish, rate limiting; 2FA va to'liq rollar keyin.
- Accessibility: klaviatura va asosiy ekran o'qigich qulayligi.
- Xaridordan ro'yxatdan o'tish talab qilinmaydi (**ASSUMPTION**, TZ tavsiyasi).

## 7. Doiradan tashqari (Out of scope, bu versiyada)
- Telegram bot va Mini App; ijarachi kabineti (do'kon o'zi kiradi).
- Marketplace, buyurtma, brón, to'lov (Click/Payme), yetkazib berish, loyalty, CRM/POS.
- QR navigatsiya ("Siz shu yerdasiz"), tadbirlar kalendari, fikr-mulohaza.
- Ko'p bosqichli analitika, 2FA, kirill qidiruvi.

## 8. Ekranlar / sahifalar ro'yxati
- Bosh sahifa (banner, qidiruv, aksiyalar, ish vaqti, manzil)
- Do'konlar ro'yxati (filtr: kategoriya, qavat, qidiruv)
- Xarita (qavat tanlash, do'kon nuqtasi)
- Do'kon kartochkasi
- Aksiyalar ro'yxati va aksiya sahifasi
- Biz haqimizda / aloqa
- Admin: kirish, do'konlar, aksiyalar, qavatlar, kontent, tasdiqlash

## 9. Texnik yo'nalish (Faza 3 da to'ldiriladi)
Batafsil: `ARCHITECTURE.md`, `decisions.md`. Dasturchi Python backend dasturchi; stack Faza 2 tadqiqotidan keyin tanlanadi.

## 10. Xavf va taxminlar
- **ASSUMPTION:** MVP = F1–F6, F8; Telegram, kabinet, analitika keyin (#8).
- **ASSUMPTION:** haqiqiy reja, do'kon ro'yxati, foto/video yo'q, demo ma'lumot ishlatiladi (#1, #2).
- **Biznes qoida (dasturchidan, 2026-12-15):** do'kon narxni o'zi belgilaydi, tasdiqsiz; yangi tovar saytga chiqishdan oldin admin tasdiqlaydi.
- **Xavf:** 1–2 hafta muddatda TZ ning to'liq hajmi sig'maydi; doirani qisqartirish zarur.
- **Xavf:** xarita ma'lumoti (SVG) qo'lda tayyorlanadi, vaqt oladi; frontend/SVG dasturchi uchun yangi.
- **Xavf:** transkripsiya xatolari (#6, #7) talqinni o'zgartirishi mumkin.
