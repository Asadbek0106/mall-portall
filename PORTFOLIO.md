# Portfolio: Asadbek Mall Portal

> Bu faylni **o'zingiz** yozasiz. AI faqat savol beradi va matnni silliqlashga yordam beradi.
> Ish beruvchi "nima qurdingiz?" emas, "**nimani o'rgandingiz va qanday fikrlaysiz?**" deb qiziqadi.

## 1. Bir jumlada
Katta savdo markaziga kelgan yoki kelmoqchi bo'lgan xaridor uchun: kerakli do'kon qaysi bino va qavatda ekanini va qanday aksiyalar borligini oldindan bilish imkonini beradi.

Katta savdo markazida buni bilish qiyin. Odam vaqtini qidirishga sarflaydi, foydali aksiyalardan esa bexabar qoladi. Men bu ma'lumotlarni bitta joyga jamladim. Xaridor do'konni nomi, tovar turi yoki kategoriyasi bo'yicha topadi, xaritada joyini ko'radi, aksiyalarni biladi va do'kon bilan bog'lanadi. Buni saytda, Telegram botda yoki Mini App'da qilish mumkin, ro'yxatdan o'tish shart emas.

*Hozir demo ma'lumot bilan ishlaydi: savdo markazi va do'konlar o'ylab topilgan.*

## 2. Havolalar
- Jonli sayt: https://www.mallportal.uz
- Telegram bot: https://t.me/mall_portal_bot
- Repo: https://github.com/Asadbek0106/mall-portall
- Demo video (1–2 daqiqa, ovozsiz, izohli): https://github.com/Asadbek0106/mall-portall/blob/main/docs/demo.mp4

## 3. Mening rolim va jarayon
Qarorlarni men qabul qildim: nima quriladi, kim uchun va qaysi xizmatlardan foydalaniladi. Kodning asosiy qismini mening topshiriqlarim bo'yicha AI yozdi, natijani ko'rib chiqib, kerak joyini o'zgartirtirdim.

Loyihani internetga asosan o'zim chiqardim: domen sotib oldim, Railway, Vercel va Neon'ni sozladim, rasmlar uchun disk va Telegram botni uladim. Tushunmagan joyimda AI'dan yordam oldim.

## 4. Texnik qarorlar
| Qaror | Nima tanladim | Nega | Muqobil |
|---|---|---|---|
| Sayt (frontend) | Next.js | Mijoz topshirig'ida tavsiya qilingan, sahifalari Google'da yaxshi topiladi. AI hammasini Django'da qilishni taklif qilgan edi, lekin men Next.js ni tanladim. | Hammasi bitta Django loyihasida |
| Backend | Django + DRF | Oldin loyiha qilganman, menga qulay. Tayyor admin paneli ham bor, bu ishni tezlashtirdi. | FastAPI (tayyor admin paneli yo'q) |
| Ma'lumotlar bazasi | PostgreSQL, Neon'da | Bepul boshlash mumkin. | Render (bepul bazasi 30 kunda tugaydi) |
| Hosting | Vercel (sayt va admin panel), Railway (backend) | Bepul boshlash mumkin. Avval mijozga ishlaydigan MVP ko'rsatmoqchiman, maqullansa, pullik va kuchliroq serverga o'tkazaman. | Render (bepul servisi ishlatilmaganda uxlab qoladi) |

Batafsil: `docs/decisions.md`

## 5. Nimani o'rgandim (eng muhim bo'lim)
1. **Serverlar.** Oldin faqat Render.com'da ishlaganman va loyihani bitta serverga joylash yetadi deb o'ylardim. Endi tushunaman: har qismni o'ziga mos xizmatga qo'yish mumkin. Sayt va admin panel Vercel'da, backend Railway'da, baza Neon'da. Ularni bir-biriga o'zim uladim. (`docs/DEPLOY.md`)
2. **Rasmlarni saqlash.** Oldin rasm saytda ko'rinsa, saqlangan deb o'ylardim. Endi tushunaman: doimiy disk bo'lmasa, sayt yangilanganda rasm o'chib ketadi. Railway'da diskni birinchi marta o'zim uladim va qayta deploy qilib tekshirdim. (`docs/DEPLOY.md`)
3. **Avval rejalash.** Oldin loyihani qura turib, yo'l-yo'lakay o'ylab ketsa ham bo'ladi deb o'ylardim. Endi tushunaman: avval tadqiqot qilib, loyihani to'liq rejalab olish kerak, qurayotganda esa faqat chiqqan kamchiliklarni tuzatgan yaxshi. Ikkalasini bir vaqtda qilish ko'p vaqt oladi va qo'shimcha muammolar chiqaradi. (`docs/RESEARCH.md`, `docs/STAGES.md`)
4. **Domen va subdomenlar.** Ahost saytidan domen sotib oldim va uni loyihamda qo'lladim. Subdomenlardan ham foydalandim: sayt `www.mallportal.uz`, admin panel `admin.mallportal.uz`, backend `api.mallportal.uz` manzilida ishlaydi. (`docs/DEPLOY.md`)

## 6. AI bilan qanday ishladim
- Loyiha qanchaga tushdi: 70.6 soat (2026-12-15 – 12-22, tanaffuslar bilan), token va $ o'lchanmagan (Pro obuna) (`ai-log/COSTS.md`)
- Promptlar soni: 87, o'rtacha baho: birinchi kuni 3.5 → 23-dekabrda 4.2 (`ai-log/PROGRESS.md`)

**Eng yaxshi promptim** admin panelni qurish uchun yozgan promptim. Unda qaysi hujjatlarni o'qish, qanday bo'limlar va xavfsizlik talablari kerakligini yozdim. Ishni 5 bosqichga bo'lib, qoida qo'ydim: har bosqichdan oldin reja ko'rsat, men "davom et" demagunimcha bajarma, noaniq joyini so'ra.

U yaxshi chiqdi, chunki AI o'zicha taxmin qilmadi: avval reja tuzdi va savollarini yozdi. Qisqa "davom et" promptlarim zaifroq chiqardi, chunki qanday natija kerakligini aytmasdim.

**AI qayerda xato qildi.** AI kirish himoyasining kodini yozdi: 10 marta xato urinishdan keyin bloklashi kerak edi. Testlar o'tgan, lekin jonli saytda sinatganimda 10 tadan ko'p urinish ham o'tib ketdi. Sababi kodda ekan, uni AI tuzatdi. Keyingi tekshiruvda 7-bo'limdagi ikkinchi muammo ham chiqdi, uning kalitini serverlarga o'zim qo'ydim.

Yana bir marta AI demo buyrug'i faqat ma'lumot qo'shadi dedi. Keyin kodni o'qib, u mavjud ma'lumotni o'chirishini aytdi va o'zini to'g'riladi. Shundan beri AI "tayyor" desa ham, jonli saytda tekshirtiraman.

## 7. Qiyinchiliklar
**Rasmlar yo'qolib qolardi.** Eng qiyini saytni serverga chiqarish bo'ldi. Admin paneldan rasm yuklardim, lekin sayt yangilansa, rasm yo'qolib qolardi. AI bilan sababini qidirdik: rasmlar vaqtinchalik xotirada turgan ekan. Doimiy disk uladim, saytni yana yangilab ko'rdim, rasm joyida qoldi.

**Begona odam xodimlarni bloklab qo'yishi mumkin edi.** Parolni 10 marta xato tergan odam 15 daqiqaga bloklanadi. Lekin tekshirsak, server panelga kirayotganlarni bir-biridan ajratmas ekan. AI kodni tuzatdi, kerakli maxfiy kalitni serverlarga o'zim qo'ydim. Endi kim xato tersa, blok faqat uning o'z internet manziliga tegadi.

Shundan bitta narsani o'rgandim: "sozladim" degani hali "ishlayapti" degani emas, albatta tekshirish kerak.

## 8. Keyingi qadam
Ko'proq real loyihalarda ishlamoqchiman. Haqiqiy mijoz bilan ishlash, foydalanuvchilar fikriga qarab loyihani yaxshilash va real muammolarni hal qilish orqali tajriba orttirmoqchiman.
