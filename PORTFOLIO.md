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
- Demo video (1–2 daqiqa): <URL>

## 3. Mening rolim va jarayon
Qarorlarni men qabul qildim: nima quriladi, kim uchun va qaysi xizmatlardan foydalaniladi. Kodning asosiy qismini mening topshiriqlarim bo'yicha AI yozdi, natijani ko'rib chiqib, kerak joyini o'zgartirtirdim.

Loyihani internetga asosan o'zim chiqardim: domen sotib oldim, Railway, Vercel va Neon'ni sozladim, rasmlar uchun disk va Telegram botni uladim. Tushunmagan joyimda AI'dan yordam oldim.

## 4. Texnik qarorlar
| Qaror | Nima tanladim | Nega | Muqobil |
|---|---|---|---|
| Stack | | | |
| Ma'lumotlar bazasi | | | |
| Hosting | | | |

Batafsil: `docs/decisions.md`

## 5. Nimani o'rgandim (eng muhim bo'lim)
> `ai-log/LEARNING.md` dan eng muhim 3–5 tasini tanlang va o'z so'zlaringiz bilan yozing.

1. **<Mavzu>** — oldin bilmasdim ... endi tushunaman ... loyihada bu yerda ishlatdim: <fayl/havola>
2.
3.

## 6. AI bilan qanday ishladim
- Loyiha qanchaga tushdi: 70.6 soat (2026-12-15 – 12-22, tanaffuslar bilan), token va $ o'lchanmagan (Pro obuna) (`ai-log/COSTS.md`)
- Promptlar soni: 87, o'rtacha baho: birinchi kuni 3.5 → 23-dekabrda 4.2 (`ai-log/PROGRESS.md`)
- Eng yaxshi promptim va nega:
- AI xato qilgan joy va men uni qanday topdim:

## 7. Qiyinchiliklar
**Rasmlar yo'qolib qolardi.** Eng qiyini saytni serverga chiqarish bo'ldi. Admin paneldan rasm yuklardim, lekin sayt yangilansa, rasm yo'qolib qolardi. AI bilan sababini qidirdik: rasmlar vaqtinchalik xotirada turgan ekan. Doimiy disk uladim, saytni yana yangilab ko'rdim, rasm joyida qoldi.

**Begona odam xodimlarni bloklab qo'yishi mumkin edi.** Parolni 10 marta xato tergan odam 15 daqiqaga bloklanadi. Lekin tekshirsak, server panelga kirayotganlarni bir-biridan ajratmas ekan. AI kodni tuzatdi, kerakli maxfiy kalitni serverlarga o'zim qo'ydim. Endi kim xato tersa, blok faqat uning o'z internet manziliga tegadi.

Shundan bitta narsani o'rgandim: "sozladim" degani hali "ishlayapti" degani emas, albatta tekshirish kerak.

## 8. Keyingi qadam
<Qaysi bilim bo'shlig'ini keyingi loyihada to'ldirmoqchisiz.>
