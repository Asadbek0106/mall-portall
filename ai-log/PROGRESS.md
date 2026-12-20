# O'sish hisoboti (Progress)

> `osish` buyrug'i bilan AI yangilaydi (`python3 scripts/prompt_stats.py` natijasi asosida).
> Oxirgi yangilanish: 2026-12-20, versiya 1.8.0.

## Prompt baholari

| Sana | Prompt | O'rtacha | Clarity | Context | Goal | Constraints |
|---|---|---|---|---|---|---|
| 2026-12-15 | 24 | 3.5 | 3.7 | 3.5 | 3.2 | 3.1 |
| 2026-12-16 | 16 | 3.4 | 3.6 | 3.5 | 3.2 | 3.1 |
| 2026-12-17 | 8 | 3.8 | 3.5 | 4.0 | 3.4 | 4.0 |
| 2026-12-18 | 8 | 4.2 | 4.5 | 4.1 | 4.1 | 4.6 |
| 2026-12-19 | 5 | 3.6 | 4.2 | 3.8 | 3.6 | 3.4 |
| 2026-12-20 | 1 | 3.0 | 4.0 | 4.0 | 2.0 | 2.0 |

- Jami 62 prompt, umumiy o'rtacha **3.6/5**.
- Trend: 15–16-dekabr 3.4–3.5 → 18-dekabr eng yuqori **4.2** (aniq rol jadvali, cheklovlar, "tayyor" mezoni bilan) → 19–20-dekabr yana 3.0–3.6. 20-dekabrdagi bitta prompt (3.0) trend uchun yetarli emas.
- Eng kuchli tomon: **Clarity** (o'rtacha 3.5–4.5) — nima kerakligi odatda aniq.
- Eng zaif tomon: **Goal** va **Constraints** — "tayyor" qanday ko'rinishi va nimaga tegmaslik ko'pincha yozilmaydi. 18-dekabr ikkalasini yozish mumkinligini ko'rsatdi (4.1 va 4.6).

## O'rganilgan mavzular
- Jami: 45 · understood: 4 · needs review: 42 (ai-log/LEARNING.md, 2026-12-20; bitta yozuvda holat ikki marta yangilangan bo'lishi mumkin, shu sababli yig'indi 45 dan farq qiladi).
- `needs review` ko'p: `savol` buyrug'i bilan har kuni 3–5 tasini takrorlash tavsiya qilinadi.

## Bosqichlar (docs/STAGES.md)
- 15 stage rejada. To'liq yopilgan (ochiq band qolmagan): **3** — Stage 10, 11, 12.
- Kod qismi bajarilgan, lekin deploy yoki qo'lda sinov qolgan: Stage 1–9, 13 (har birida 1–9 ochiq band, asosan deploy, jonli URL va real qurilmada sinov).
- Boshlanmagan: Stage 14 (1.8.0), Stage 15 (1.9.0) — Stage 14 nomidagi 1.8.0 versiyasi boshqa ish (gap fixes) uchun ishlatildi; STAGES dagi versiya raqamlarini yangilash kerak.
- Relizlar: CHANGELOG da 14 ta versiya yozuvi; git tag faqat 3 ta (v1.7.0, v1.7.1, v1.8.0).
- Fazalar: 1–3 tugagan, hozir **4 (Build)**; 5-fazaga o'tishga 3 bloker qoldi (TODOS → Now).
