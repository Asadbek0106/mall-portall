# 01 — Birinchi suhbat: buyurtmachi materiallari va doira

Sana: 2026-12-15 · Manba: `projects/mall-portal/inputs/` (3 ovozli xabar + TZ) va dasturchi bilan suhbat.

## Buyurtmachi o'z so'zi bilan nima istaydi
Savdo markazi uchun zamonaviy, minimalistik, premium veb-sayt: do'konni tez topish, qavatlar bo'yicha interaktiv xarita (do'kon bosilsa qizil nuqta qavat va joyni ko'rsatadi), kategoriyalar, do'kon bilan bog'lanish (telefon, Telegram), aksiyalar bo'limi, haqiqiy foto va dron video, telefon/planshet/kompyuterda ishlash. Kelajakda marketplace.

## Noaniq / qarama-qarshi joylar
1. Ovoz xabarlarida yo'q, lekin TZ da bor: 4 rol, 2FA, audit jurnali, analitika, CSV/Excel import, uptime 99.5%, Lighthouse ≥ 80.
2. Ikki xil Telegram bot: xaridor boti va do'konchi boti. TZ ularni aralashtiradi.
3. Marketplace: ovozda "kelajakda", TZ da "MVP da yo'q".
4. Narx/tovar kiritish: ovozda do'kon o'zi kiritadi, TZ da admin tasdiqlaydi.
5. Transkripsiya xatolari: "to'lov moslashgan" = ehtimol "to'liq moslashgan (responsive)". 1-xabar gap o'rtasida uzilgan.
6. TZ muddati 8–13 hafta, bizda 1–2 hafta.
7. Reja, do'konlar ro'yxati, logo, foto, byudjet, sana berilmagan.

## Dasturchi javoblari (qarorlar)
- **Doira:** sayt, xarita, aksiyalar (va katalog) birinchi; Telegram Mini App va qolganlari keyinroq. (Talqin: ASSUMPTION, PRD ga qarang.)
- **Dasturchi profili:** Python backend. Frontend, xarita (SVG) va deploy yangi o'rganiladigan qismlar bo'lishi mumkin.
- **Stack:** talablardan kelib chiqib AI tanlaydi (Faza 2–3, tadqiqot bilan).
- **Demo:** o'ylab topilgan markaz nomi **"Asadbek"**, o'ylab topilgan do'konlar, xaridorga ko'rsatish uchun.
- **Narx qoidasi:** do'kon narxni o'zi belgilaydi, tasdiq kerak emas. Yangi tovar qo'shilsa, sayt chiqarishdan oldin admin tasdiqlaydi.

## Ochiq savollar
Hammasi `../OPEN_QUESTIONS.md` da.
