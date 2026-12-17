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
  BUILDING ||--o{ FLOOR : has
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
  BUILDING {
    string code "A-D, zona kodi va reja fayli boshida"
    string name
    int sort_order
  }
  FLOOR {
    int number "bino ichida noyob"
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
- `Zone.code` frontenddagi SVG elementining `id` iga teng (`B-2-03` = Chinor binosi, 2-qavat, 3-joy). Zonasi yo'q do'kon xaritada belgilanmaydi, ro'yxatda ko'rinadi (PRD 10.5).
- Bino (2026-12-17, dasturchi qarori "Sayt = 3D"): markaz 4 bino (Navroʻz, Chinor, Zarafshon, Gulshan) × 3 qavat. Demo ma'lumotning yagona manbai — `frontend/lib/demo3d/data.ts`; `scripts/export-demo-mall.mts` undan `demo_mall.json` (backend seed uchun) va 12 ta reja (`public/maps/<bino>-<qavat>.svg`) yasaydi. Shu sabab `/3d`, do'konlar ro'yxati va 2D xarita bir xil do'konlarni bir xil joyda ko'rsatadi; testlar buni tekshiradi.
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
    public/maps/            A-1.svg … D-3.svg (generated from lib/demo3d/data.ts)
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

### 8.1 Dizayn tizimi (2026-12-16): tokenlar va qo'llanma
Hamma qiymatlar `frontend/app/tokens.css` da, 4 qatlam: **primitiv** (palitra) → **semantik** (`--color-text`, `--color-accent`: rang nima UCHUN) → **komponent** (`--button-height`, `--card-padding`) → **eski nomlar** (`--bg`, `--card`, ...; `globals.css` hali shularni ishlatadi, qiymatlar o'zgarmagan). Qoida: komponent CSS ida hex yozilmaydi, faqat semantik yoki komponent token.

**Ranglar** (kontrast fonga nisbatan; hammasi oddiy matn uchun ≥ 4.5)
| Vazifa | Token | Yorug' | Qorong'i |
|---|---|---|---|
| Fon / karta / input | `--color-bg` / `--color-surface` / `--color-surface-raised` | #F1E8DA / #FAF5EC / #FFF | #16130F / #211C16 / #2A241C |
| Asosiy matn / ikkinchi matn | `--color-text` / `--color-text-muted` | 14.3 / 6.5 | 15.8 / 9.8 |
| Asosiy (bronza): havola, asosiy tugma, fokus | `--color-accent` | #7E5F2F, 4.85 | #D6AE6B, 8.9 |
| Ikkilamchi (to'q feruza): teg, ikkilamchi tugma, tadbir sanasi | `--color-secondary` | #2F5D62, 6.0 | #7FB5B0, 8.1 |
| Holat: muvaffaqiyat / ogohlantirish / xavf / ma'lumot | `--color-success` ... `--color-info` (+ `-bg`) | 5.3 / 4.9 / 5.5 / 5.7 | 9.0 / 9.7 / 7.6 / 8.8 |
| Control chegarasi (input) | `--color-border-strong` | #8F7D62, oqda 3.98 (≥ 3, WCAG 1.4.11) | #86745C |
| Xarita pini | `--color-marker` | #C62B1E | #FF6A55 |

Do'kon holati: "Ochiq" = success, "Hozir yopiq" = warning, "Vaqtincha yopiq" = danger. **Rang yolg'iz ishlatilmaydi**: doim matn va belgi bilan (WCAG 1.4.1).
**Qorong'i rejim** tokenlari tayyor, lekin faqat `<html data-theme="dark">` bilan yoqiladi. `globals.css` dagi qattiq `#fff` lar tokenlarga ko'chirilgach `prefers-color-scheme` ga ulanadi (izoh `tokens.css` da).

**Shrift:** sarlavha `--font-serif` (Georgia), matn `--font-sans` (tizim shrifti). Yuklab olinmaydi (Lighthouse), har platformada oʻ, gʻ va kirill bor. O'lchamlar: 13 / 14 / **16** / 18 / 20 / 24 / 28–36 (h1, `clamp`) / 32–48 (hero). Input doim 16px (iOS zoom qilmasin). Qator balandligi: sarlavha 1.2, matn 1.55.
**Oraliq:** 4px to'r: 4, 8, 12, **16** (telefonda chet), 20, 24, 32, 40, 48, 64. Kartalar orasi 16, bo'limlar orasi 32–48.
**Radius:** 8 (til tugmasi), 10 (tugma, input), 14 (karta), 20 (hero), 999 (badge, chip).
**Soya:** kartalar tekis (chegara bilan); `--shadow-md` hover va yopishqoq header, `--shadow-lg` popover, xaritadagi karta, telefondagi sidebar. Fokus: `--ring` (3px bronza).
**Bosiladigan har narsa** kamida 44px balandlikda (`--tap-target`).

### 8.2 Komponentlar
| Komponent | Tuzilishi | Holatlar va qoidalar | Hozirgi klass |
|---|---|---|---|
| **Tugma** | Asosiy: accent fon + `--color-on-accent`. Ikkilamchi: secondary fon. Chegarali (outline): surface + `--color-border-strong`. Matnli (link-button) | Balandlik 44, padding 0 20, radius 10, shrift 16/600. Hover: `--color-accent-hover`; fokus: `--ring`; disabled: 50% shaffof, `cursor: not-allowed`. Bir ekranda bitta asosiy tugma | `.button`, `.link-button` |
| **Input / select** | Yorliq tepada (14/600, muted), maydon, xato matni pastda (danger + belgi) | Balandlik 44, fon `--color-surface-raised`, chegara `--color-border-strong`, radius 10, matn 16. Fokus: chegara accent + `--ring`. Placeholder yorliq o'rnini bosmaydi | `.field` |
| **Do'kon kartasi** | Chapda 64px rasm yoki bosh harf; nom (18 serif), tovar turlari (muted), meta: qavat · kategoriya (accent 14); pastda "📍 Xaritada" | Karta butunligicha havola; hover: chegara accent. Bo'sh maydon ko'rsatilmaydi. Holat bo'lsa: badge (pill, `-bg` fon + matn + belgi) | `.store-card`, `.store-item` |
| **Aksiya kartasi** | Banner 16:9 (lazy), sarlavha, shart (2 qator), muddat badge ("… gacha"), do'kon havolasi | Faqat faol aksiya; 3 kundan kam qolsa muddat badge warning. Bannersiz ham chiroyli (sunken fon + sarlavha) | `.promo-card` |
| **Tadbir kartasi** (keyingi bosqich, TZ: "tadbirlar taqvimi") | Chapda 56px sana bloki (kun katta, oy kichik; secondary), o'ngda nom, vaqt, joy (qavat), "Xaritada" | O'tgan tadbir ko'rinmaydi (aksiya qoidasi kabi). Sana `<time datetime>` bilan | — (hali yo'q) |
| **Sidebar** | Kompyuterda 280px chap panel (xarita: qavatlar va do'konlar ro'yxati; katalog: filtrlar). Telefonda pastdan chiquvchi panel yoki filtr bloki | Surface fon, chegara o'ngda; telefonda `--shadow-lg`, `--z-overlay`, Esc va "Yopish" tugmasi, fokus ichida qoladi | `.map-layout` (qisman) |
| **Header** | Chapda brend (serif) + "Savdo markazi", o'ngda UZ/RU; ostida menyu | Balandlik 64, surface fon, pastki chegara; joriy sahifa `aria-current` + tagi chizilgan. Telefonda menyu 2 qatorga o'raladi, skroll yo'q | `.site-header`, `.header-nav`, `.lang-switch` |
