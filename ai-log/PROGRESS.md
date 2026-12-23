# O'sish hisoboti (Progress)

> `osish` buyrug'i bilan AI yangilaydi (`python3 scripts/prompt_stats.py` natijasi asosida).
> Oxirgi yangilanish: 2026-12-23, versiya 1.13.3.

## Prompt baholari

| Sana | Prompt | O'rtacha | Clarity | Context | Goal | Constraints |
|---|---|---|---|---|---|---|
| 2026-12-15 | 24 | 3.5 | 3.7 | 3.5 | 3.2 | 3.1 |
| 2026-12-16 | 16 | 3.4 | 3.6 | 3.5 | 3.2 | 3.1 |
| 2026-12-17 | 8 | 3.8 | 3.5 | 4.0 | 3.4 | 4.0 |
| 2026-12-18 | 8 | 4.2 | 4.5 | 4.1 | 4.1 | 4.6 |
| 2026-12-19 | 5 | 3.6 | 4.2 | 3.8 | 3.6 | 3.4 |
| 2026-12-20 | 3 | 3.7 | 3.5 | 3.5 | 2.5 | 2.5 |
| 2026-12-21 | 4 | 4.0 | 4.0 | 4.2 | 3.5 | 3.5 |
| 2026-12-22 | 14 | 3.9 | 4.0 | 4.1 | 3.6 | 3.6 |
| 2026-12-23 | 5 | 4.2 | 4.2 | 4.0 | 4.0 | 3.6 |

- Jami 87 prompt, umumiy o'rtacha **3.7/5**.
- Trend: 15–16-dekabr 3.4–3.5 → 21–23-dekabr 3.9–4.2. Eng yuqori kunlar: 18 va 23-dekabr.
- O'sgan tomon: **Goal** (3.2 → 23-dekabrda 4.0 atrofida): vazifa, sabab va keyingi qadam birga yoziladi.
- Zaif tomon: **Constraints**. "Taxmin qilma" deyarli har promptda bir xil; aniq chegara (nimaga tegmaslik, qaysi muhit) kamroq yoziladi.

## O'rganilgan mavzular (2026-12-23)
- Jami 63 yozuv; aniq `understood` holati 5 tasida, qolgani `needs review`.
- LEARNING bo'yicha 5 ta asosiy mavzu (AI tanlovi; PORTFOLIO uchun dasturchi o'zi tanlaydi):
  1. Ruxsat faqat backendda: rollar, 2FA, sessiya + CSRF.
  2. "Ishonma, tekshir": Telegram `initData` imzosi, webhook kaliti, proxy manzili.
  3. Server oldidagi proxy: rate limit kimni sanaydi (jonli saytda topilgan xato).
  4. Yagona manba: xarita, bot va sayt bitta bazadan.
  5. Deploy: CI darvozasi, volume, rollback kodni qaytaradi, bazani emas.
- Keyingi o'rganish: `savol` bilan `needs review` mavzularini takrorlash; zaxira va monitoring (loyihada hali yo'q).

## Bosqichlar
- Fazalar 1–5 yopilgan, hozir **6 (Reflect)**. Versiya 1.13.3 jonli.
- Stage 14–15 dan qolgan bandlar TODOS → Open da.
