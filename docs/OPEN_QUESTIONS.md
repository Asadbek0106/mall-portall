# Ochiq savollar va kutilayotgan qarorlar

> Loyiha to'xtab qolmasligi uchun AI ba'zan biror narsani **taxmin qiladi**. Bu taxminlar yo'qolmasligi kerak:
> har biri shu yerga yoziladi, kim hal qilishi kerakligi bilan — **buyurtmachi** (stakeholder) yoki **dasturchi** (siz).
> Qaror qabul qilingach: holat `hal qilindi`, javob yoziladi va qaror `decisions.md` ga ko'chiriladi.

| # | Savol | Kim hal qiladi | Hozircha nima taxmin qilindi | Nega muhim | Holat | Javob |
|---|---|---|---|---|---|---|
| 1 | Nechta qavat va do'kon bor? Reja (DWG/PDF) va ijarachilar ro'yxati bormi? | buyurtmachi | Demo: 3 qavat, ~24 o'ylab topilgan do'kon | Xarita va katalog hajmi shunga bog'liq | ochiq | |
| 2 | Logo, brendbuk, domen, haqiqiy foto va dron video? | buyurtmachi | Demo nom "Asadbek", stok/placeholder rasmlar, video yo'q | Premium ko'rinish haqiqiy kontentga bog'liq | ochiq | |
| 3 | Byudjet va ishga tushirish sanasi? | buyurtmachi | Cheklov yo'q, bepul hosting | Stack va hosting tanloviga ta'sir qiladi | ochiq | |
| 4 | Kontent uchun kim mas'ul, moderatsiya tartibi? | buyurtmachi | Bitta admin hamma narsani tasdiqlaydi | Eskirgan ma'lumotni oldini oladi | ochiq | |
| 5 | Marketplace da sotuvchi kim bo'ladi (markaz yoki do'kon)? Hozir kerakmi? | buyurtmachi | MVP da yo'q, faqat katalog | To'lov va yuridik talablarni belgilaydi | ochiq | |
| 6 | Ovozdagi 1-xabar uzilgan: marketplace haqida fikr tugamagan. Nima aytmoqchi edi? | buyurtmachi | Do'kon tovarlarini ko'rib tanlash (katalog) deb tushunildi | Doirani aniqlaydi | ochiq | |
| 7 | "To'lov moslashgan" nimani anglatadi? | buyurtmachi | "To'liq moslashgan (responsive)" | Xato talqin to'lov integratsiyasini keltirib chiqaradi | ochiq | |
| 8 | MVP ga kiradiganlar: sayt, xarita, aksiyalar. "Qolganini keyin" = bot, Mini App, ijarachi kabineti, analitika, 2FA. To'g'rimi? | dasturchi | Shunday, katalog ham MVP da (xarita unga bog'liq). 2026-12-17: dasturchi sayt tayyor deb, bot, Mini App va kabinetga o'tishni aytdi (tartib va doira tasdiqlanmagan) | 1–2 hafta muddatga sig'dirish | taxmin | |
| 9 | Do'kon narxni tasdiqsiz o'zgartiradi, yangi tovarni admin tasdiqlaydi. Narx noto'g'ri bo'lsa mas'ul kim? | buyurtmachi | Do'kon mas'ul; admin narxni ko'ra oladi va yashira oladi | Yuridik va obro' xavfi | ochiq | |
| 10 | Ijarachi kabineti qachon qo'shiladi va u qanday kiradi (login, Telegram)? | dasturchi | MVP da yo'q; admin hamma ma'lumotni qo'lda kiritadi | Qoidalar (#9) amalda shu kabinetda ishlaydi | ochiq | |
| 11 | Til: o'zbek (lotin va kirill) va rus. MVP da ikkalasimi? | dasturchi | MVP: o'zbek (lotin) va rus ikkalasi Must; kirill qidiruvi Could | Tarjima hajmi, qidiruv murakkabligi | hal qilindi | Dasturchi 2026-12-15: ikkala til mijoz talabi |
| 12 | Shaxsiy ma'lumot (telefon, Telegram) va maxfiylik siyosati | buyurtmachi | Faqat do'kon aloqasi ko'rsatiladi, xaridordan ma'lumot yig'ilmaydi | O'zbekiston qonuni | ochiq | |
| 13 | Ish vaqti, manzil, umumiy telefon/Telegram markazning o'zi uchun? | buyurtmachi | Demo uchun o'ylab topilgan qiymatlar | Bosh sahifaning asosiy ma'lumoti | ochiq | |
| 14 | Kategoriyalarning to'liq ro'yxati va bir do'kon bir nechta kategoriyada bo'lishi mumkinmi? | buyurtmachi | O1 dagi 5 ta + "boshqa"; ko'p kategoriya mumkin | Filtr va katalog tuzilishi | ochiq | |
| 15 | Domen, hosting va kod egasi kim? (TZ: buyurtmachi nazoratida) | buyurtmachi | Demo bepul hostingda, keyin ko'chiriladi | Deploy va topshirish | ochiq | |
| 16 | Muvaffaqiyat uchun raqamlar (tashrif, aloqa bosishi) buyurtmachida bormi? | buyurtmachi | PRD dagi M1–M5 demo mezonlari (taxmin) | Natijani baholash | ochiq | |
| 17 | Bo'sh (ijaradagi) zonalar xaritada ko'rsatilsinmi? | dasturchi | Ha, "ijaraga" belgisi bilan emas, neytral rangda | Xarita ko'rinishi | taxmin | |
| 18 | Til ustuvorligi: o'zbek (lotin) Must, rus Should (muddat tufayli) | dasturchi | Shunday | Tarjima hajmi | hal qilindi | Dasturchi 2026-12-15: ikkalasi ham Must (mijoz talabi). #11 ga qarang |
| 19 | Vercel Hobby (bepul) faqat shaxsiy/notijorat foydalanish uchun. Mijozga ko'rsatiladigan demo shunga kiradimi? | dasturchi | Demo bepul rejada; mijozga topshirishda mijoz o'z hisobida (Pro) | Qoidabuzarlik va sayt o'chib qolish xavfi | ochiq | |
| 20 | Railway bepul reja: hujjatlar $5 oylik kredit deydi, eski sahifalar $1 deydi; sinov tugagach xizmat to'xtaydi. Backend uchun qancha pul ketadi? | dasturchi | Hobby $5/oy ga tayyorlanamiz yoki demo oralig'ida sinov krediti | Backend o'chib qolmasligi | ochiq | |
| 21 | Backend freymvorki: Django (+ DRF, admin tayyor) yoki FastAPI? Frontend Next.js ekanligi qayd etildi, backend aytilmagan | dasturchi | Django + DRF tavsiya (admin va i18n uchun); Faza 3 da qaror | Admin panel ishi hajmi | hal qilindi | Dasturchi 2026-12-15: Django + DRF (DRF ni yaxshi biladi); decisions.md ga qarang |
| 22 | Topshirish sanasi qachon? (kuniga ~4 soat ma'lum, sana noma'lum) | dasturchi | ~12 ish kuni (≈48 soat) | Stage lar sig'adimi | ochiq | |
| 23 | Do'kon rasmlarini admin orqali yuklash: rasm qayerda saqlanadi (Railway disk saqlanmasligi mumkin)? | dasturchi | MVP: rasm manzili (`photo_url`), yuklash keyin | Admin qulayligi | ochiq | |
| 24 | Uch dizayn yo'nalishidan (A premium issiq, B monoxrom, C yumshoq yorug') qaysi biri; mijoz qaysini yoqtiradi? | dasturchi | Tanlanmagan; mijoz fikri noma'lum, shuning uchun dizayn tokenlari almashtiriladigan qilinadi | Stage 2 dizayni | hal qilindi (dasturchi) | Dasturchi 2026-12-15: A, palitra salgina to'qlashtirilgan. Mijoz fikri hali noma'lum, mijoz ko'rgach o'zgarishi mumkin |
| 25 | Xaridorlar o'zbekcha do'kon nomini kirill harflarida ham yozadimi ("Нур" → "Nur")? Qidiruv transliteratsiya qilsinmi? | buyurtmachi | Yo'q: qidiruv katta-kichik harf va apostrof turlarini tenglashtiradi, lekin kirill↔lotin almashtirmaydi | Qidiruvda do'kon topilmay qolishi (PRD M1) | taxmin | |
| 26 | Haqiqiy fotosuratlar va dron videosi (TZ 2-band) qachon va qaysi formatda beriladi? | buyurtmachi | Bosh sahifada bezakli banner (rasm emas); do'kon rasmlari o'rnida bosh harf | Premium ko'rinish, bosh sahifa | taxmin | |
| 27 | Qavatlarning haqiqiy rejalari (DWG/PDF) bormi? Ulardan SVG yasash kimning ishi? | buyurtmachi | O'ylab topilgan 3 qavat, har birida 8 zona; zona `id` = admin dagi kod, shuning uchun reja fayli almashtirilsa kod o'zgarmaydi | Xarita to'g'riligi (PRD M2) | taxmin | |
| 28 | Do'kon holati nomlari: "Ochiq", "Hozir yopiq", "Vaqtincha yopiq" (ru: "Открыто", "Сейчас закрыто", "Временно закрыто") to'g'rimi? (Dasturchi briefda #22 deb yozgan, lekin #22 topshirish sanasi, shuning uchun alohida savol) | buyurtmachi | Shu uch nom, 3D demo sahifasida | Xaridor do'konga kelib, yopiq eshikka duch kelmasligi | taxmin | |
| 29 | Telegram Mini App ichida `tel:` havolasi Android va iOS da qo'ng'iroqni ochadimi? | dasturchi | Ochadi deb hisoblandi; raqam matn sifatida ham ko'rsatiladi | "Qo'ng'iroq" tugmasi Mini App da ishlashi | taxmin | |
| 30 | 3D konsept (4 bino) buyurtmachiga kerakmi, yoki haqiqiy markaz uchun 3D qilinsinmi? Haqiqiy markazda nechta bino/blok bor va ularning nomlari qanday? | buyurtmachi | 2026-12-17 dan: dasturchi qarori bilan butun sayt 3D demodagi 4 bino (Navroʻz, Chinor, Zarafshon, Gulshan) × 3 qavat, 60 o'ylab topilgan do'kon; backendda `Building` modeli bor | Haqiqiy binolar soni va nomlari kelsa, faqat seed ma'lumoti va rejalar almashadi | taxmin | |
| 31 | 3D demodagi "4 bino" rasmdagidek bitta binoning 4 bloki (qatorda tutashgan) bo'lsinmi, yoki 4 ta alohida bino? | dasturchi | Rasmga ko'ra: bitta uzun bino, 4 blok qatorda, o'rtada kirish | 3D majmua ko'rinishi va kamera | taxmin | |
| 32 | Do'konlar sahifasida bino tanlanmagan holda qidiruv yoki filtr hamma binolardan qidirsinmi, yoki avval bino tanlash shartmi? | dasturchi | Hamma binolardan qidiradi; bino tanlansa faqat shu binodan | Do'kon nomini bilgan xaridor binoni bilmasa ham topa olishi | taxmin | |
