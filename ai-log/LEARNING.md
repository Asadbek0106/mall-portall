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
