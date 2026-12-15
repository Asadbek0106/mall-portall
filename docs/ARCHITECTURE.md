# Arxitektura

> Versiya 0.1 · 2026-12-15 · Faza 3. Asos: `PRD.md` v0.4, `RESEARCH.md`, `decisions.md`.
> Hali tekshirilmagan joylar **TEKSHIRILADI** deb belgilangan: ularni tegishli stage da rasmiy hujjatdan tasdiqlaymiz.

## 1. Umumiy ko'rinish
```mermaid
flowchart LR
  V[Xaridor brauzeri] -->|HTML| FE[Next.js · Vercel]
  FE -->|server tomonida GET /api/...| BE[Django + DRF · Railway]
  A[Admin brauzeri] -->|/admin login| BE
  BE --> DB[(PostgreSQL · Neon)]
  BE -->|saqlanganda: revalidate so'rovi| FE
```
Asosiy g'oya: **xaridorning brauzeri backend ga murojaat qilmaydi.** Next.js sahifani serverda API dan olingan ma'lumot bilan tayyorlaydi va keshlaydi (ISR). Shuning uchun xaridor tomonda CORS kerak emas, backend ochiq zararli so'rovlardan kamroq ta'sirlanadi va sahifa tez ochiladi. Admin Django ning o'z admin sahifasida ishlaydi.

## 2. Stack
| Qatlam | Texnologiya | Qaror (decisions.md) |
|---|---|---|
| Frontend | Next.js (App Router), React, TypeScript | 2026-12-15 Next.js + Vercel/Railway/Neon |
| Backend | Django + Django REST Framework (DRF) | 2026-12-15 Django + DRF |
| Ikki til (baza) | django-modeltranslation (TEKSHIRILADI: joriy versiya) | 2026-12-15 Django + DRF |
| Ikki til (interfeys) | Next.js marshrutlash `/uz`, `/ru` + tarjima kutubxonasi (TEKSHIRILADI: next-intl va muqobillar) | Stage 2 da qaror |
| Database | PostgreSQL (Neon) | 2026-12-15 Next.js + Vercel/Railway/Neon |
| Xarita | Inline SVG + svg-pan-zoom | Stage 3 da qaror |
| Hosting | Vercel (frontend), Railway (backend), Neon (baza) | 2026-12-15 Next.js + Vercel/Railway/Neon |
| Auth | Django admin: login + parol (2FA keyingi bosqich) | 2026-12-15 Admin auth |
| Rendering | Server render + ISR (qayta tekshirish va tegishli o'zgarishda yangilash) | 2026-12-15 ISR |
| Dizayn | Yo'nalish A (premium issiq), to'qlashtirilgan palitra, 8-bo'lim | 2026-12-15 Design direction A |

## 3. Ma'lumotlar modeli
Har matn maydoni `_uz` va `_ru` qiymat saqlaydi (modeltranslation). Faqat ommaviy maydonlar ko'rsatilgan.

```mermaid
erDiagram
  FLOOR ||--o{ ZONE : has
  ZONE |o--o| STORE : "bir do'kon"
  STORE }o--o{ CATEGORY : in
  STORE ||--o{ PROMOTION : "ixtiyoriy"
  MALL_INFO {
    string address
    string working_hours
    string phone
    string telegram
  }
  FLOOR {
    int number
    string name
    string svg_file
  }
  ZONE {
    string code "SVG id bilan bir xil"
  }
  STORE {
    string slug
    string name
    text description
    string product_types
    string phone
    string telegram
    string working_hours
    string photo_url
    bool is_published
  }
  CATEGORY {
    string slug
    string name
  }
  PROMOTION {
    string title
    text conditions
    datetime starts_at
    datetime ends_at
    string banner_url
    bool is_published
  }
```
Qoidalar:
- `Zone.code` frontenddagi SVG elementining `id` iga teng (`zone-2-07` kabi). Zonasi yo'q do'kon xaritada belgilanmaydi, ro'yxatda ko'rinadi (PRD 10.5).
- Aksiya faol: `is_published` va `starts_at ≤ hozir < ends_at`. Bu shart **API da** tekshiriladi, frontend ga ishonilmaydi (PRD M3).
- Do'kon `is_published=False` bo'lsa, API uni qaytarmaydi (tasdiqlanmagan ma'lumot ommaga chiqmaydi, PRD 10.4).
- `MALL_INFO` bitta yozuv (markaz ish vaqti, manzil, aloqa).
- Jurnal: avval Django admin ning o'z `LogEntry` si (kim, qachon, nima). Kerak bo'lsa `django-simple-history` (TEKSHIRILADI, Stage 5).
- Keyingi bosqich (hozir yo'q): `Product`, ijarachi foydalanuvchi va rollar (PRD F16, F17).

## 4. Asosiy oqimlar
**Xaridor do'kon qidiradi va xaritada ko'radi**
1. Brauzer `/uz/stores` ni so'raydi. Next.js keshdagi tayyor sahifani beradi (kesh bo'lmasa API dan oladi).
2. Do'konlar ro'yxati sahifa bilan birga yuboriladi (demo: ~24 do'kon). Qidiruv va filtr brauzerda, tarmoqsiz ishlaydi: matn kichik harfga o'tkaziladi, belgilar normallashtiriladi (o', g' variantlari).
3. Do'kon bosilsa `/uz/stores/<slug>` ochiladi; "Xaritada ko'rish" `/uz/map?store=<slug>` ga olib boradi.
4. Xarita sahifasi do'konning zonasini va qavatini topadi, shu qavat SVG sini ochadi, zonani ajratadi va qizil belgi qo'yadi.

**Admin kontentni o'zgartiradi**
1. Admin `/admin` ga login va parol bilan kiradi (Railway dagi Django).
2. Do'kon yoki aksiyani saqlaydi. Django `post_save` signali Next.js ning `/api/revalidate` manziliga maxfiy sarlavha bilan so'rov yuboradi (tegishli kesh yorlig'i bo'yicha).
3. Next.js keshdagi sahifalarni yangilaydi. Agar so'rov muvaffaqiyatsiz bo'lsa, saqlash to'xtatilmaydi: xato jurnalga yoziladi va sahifa belgilangan muddatdan (masalan 60 soniya) keyin o'zi yangilanadi.

**Aksiya muddati tugaydi**
API faqat faol aksiyalarni qaytaradi; aksiyalar va bosh sahifa qisqa muddatli kesh bilan (taxminan 60 soniya) ishlaydi, shuning uchun muddati o'tgan aksiya eng ko'pi bilan shu vaqt ko'rinib qolishi mumkin. Buni qabul qilamiz va PRD M3 ga muvofiq testda tekshiramiz.

## 5. Xavfsizlik
| Mavzu | Qaror |
|---|---|
| Maxfiy kalitlar | Faqat `.env` (gitignore) va Vercel/Railway muhit o'zgaruvchilarida. `.env.example` da bo'sh qiymatlar. `NEXT_PUBLIC_` prefiksli o'zgaruvchiga maxfiy narsa yozilmaydi |
| Backend manzili | Server tomonidagi o'zgaruvchi (`API_URL`); brauzerga chiqmaydi |
| CORS | Xaridor tomonda backend ga to'g'ridan-to'g'ri so'rov yo'q, shuning uchun CORS yopiq; `django-cors-headers` kerak bo'lsa faqat aniq manzillar bilan |
| Ommaviy API | Faqat o'qish (GET), autentifikatsiyasiz; DRF throttling bilan cheklanadi |
| Admin kirish | Login va parol; kirish urinishlariga cheklov (django-axes yoki shunga o'xshash, TEKSHIRILADI); kuchli parol; 2FA keyin (django-otp, TEKSHIRILADI) |
| Revalidate | Maxfiy sarlavha bilan; kalit noto'g'ri bo'lsa 401 |
| Kiritilgan ma'lumot | Django ORM (SQL qo'shishdan himoya), DRF serializer tekshiruvi; React matnni o'zi escape qiladi, `dangerouslySetInnerHTML` ishlatilmaydi |
| HTTPS | Vercel va Railway ikkalasi HTTPS beradi (TEKSHIRILADI Faza 5) |
| Rasmlar | Railway disk i saqlanmaydigan bo'lishi mumkin (TEKSHIRILADI): MVP da rasmlar `photo_url` (frontend `public/` dagi demo rasmlar yoki tashqi manzil); admin orqali yuklash keyingi bosqich (OPEN_QUESTIONS #23) |
| Shaxsiy ma'lumot | Xaridordan hech narsa yig'ilmaydi; ko'rsatiladigan telefon/Telegram do'konning ish aloqasi |

## 6. Papkalar tuzilmasi (monorepo)
```
mall-portall/
  backend/                  Django loyihasi (Railway root: backend/)
    config/                 settings, urls
    catalog/                Floor, Zone, Category, Store
    promotions/             Promotion
    mallinfo/               MallInfo
    tests/
    manage.py, requirements.txt
  frontend/                 Next.js (Vercel root: frontend/)
    app/[locale]/           sahifalar: /, stores, stores/[slug], map, promotions, about
    app/api/revalidate/     kesh yangilash (maxfiy sarlavha)
    components/             StoreCard, MapView, FloorSwitcher, ...
    lib/api.ts              backend bilan serverdan muloqot
    public/maps/            floor-1.svg, floor-2.svg, floor-3.svg
    public/demo/            demo rasmlar
    messages/               uz.json, ru.json (interfeys matnlari)
  docs/  ai-log/  scripts/  guide/
```

## 7. Ma'lum cheklovlar va xavflar
- Ikki alohida deploy (Vercel, Railway) birinchi stage da ishga tushiriladi, oxirgi kunga qoldirilmaydi (PRD R1).
- Next.js server render va ISR ning Vercel Hobby limitlari TEKSHIRILADI (OPEN_QUESTIONS #19).
- Railway bepul reja noaniq (OPEN_QUESTIONS #20): `/health` orqali ishlashini tekshirib turamiz.
- SVG xarita qo'lda tayyorlanadi: zona shaklini o'zgartirish dasturchi ishi; do'kon↔zona bog'lanishi admin da.

## 8. Dizayn tokenlari (yo'nalish A, premium issiq)
Dasturchi A ni tanladi va "ranglar ochroq, lekin salgina to'qroq" dedi. Talqin (ASSUMPTION): umumiy ko'rinish yorug' qoladi, fon va bronza avvalgidan biroz to'yinganroq. Qiymatlar CSS o'zgaruvchilari sifatida bitta joyda turadi (`frontend/app/globals.css`), shuning uchun mijoz fikriga qarab almashtirish oson.

| Token | Qiymat | Vazifa |
|---|---|---|
| `--bg` | #F1E8DA | sahifa foni |
| `--card` | #FAF5EC | karta, qidiruv maydoni |
| `--map-fill` | #E4D6BE | xarita zonalari |
| `--line` | #D6C9B2 | ingichka chiziqlar |
| `--text` | #1C1A17 | asosiy matn |
| `--text-2` | #5A5042 | ikkinchi darajali matn |
| `--accent` | #7E5F2F | bronza: havola, tugma, fokus |
| `--marker` | #C62B1E | xaritadagi qizil **pin** (mijoz "qizil nuqta" degan; dasturchi pinni tanladi) |

Kontrast (WCAG nisbati, hisoblangan 2026-12-15): asosiy matn/fon 14.3, ikkinchi matn/fon 6.5, bronza/fon 4.85, bronza/karta 5.42, oq matn bronza tugmada 5.89 (hammasi oddiy matn uchun 4.5 dan yuqori); qizil belgi/zona 3.89 (matn emas, 3 dan yuqori). Avvalgi bronza (#9A7B4F) fonida 3.6 edi: 4.5 dan past, shuning uchun to'qlashtirildi.
Tipografiya: sarlavha serif, matn sans-serif. Aniq shriftlar Stage 2 da tanlanadi; lotin (oʻ, gʻ) va kirill harflarini qo'llashi shart (TEKSHIRILADI).
