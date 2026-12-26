"""Fill the database with INVENTED demo data for the "Asadbek" mall.

Safe to run many times: records are matched by slug/code/number and updated, never duplicated.
Promotion dates are set relative to "now", so after a few weeks re-run the command to refresh them.
No user accounts are created here: make an admin with `python manage.py createsuperuser`.
"""
from datetime import timedelta

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

import csv
import json
from pathlib import Path

from catalog.models import Building, Category, Floor, Store, Zone
from mallinfo.models import MallInfo
from promotions.models import Promotion

# The demo mall is the mall of the 3D demo (developer, 2026-12-17: "Sayt = 3D"): 4 blocks x 3 floors, 60 shops.
# The JSON is exported from frontend/lib/demo3d/data.ts by frontend/scripts/export-demo-mall.mts; never edit it by hand.
DEMO_MALL = Path(__file__).resolve().parents[2] / "demo_mall.json"


# What each demo store sells (list from the developer, 2026-12-26): the same rows as the store import file
# (columns slug;product_types_uz;product_types_ru), so seeding and importing give the same goods words.
DEMO_GOODS = Path(__file__).resolve().parents[2] / "demo_goods.csv"


def load_demo_mall():
    return json.loads(DEMO_MALL.read_text(encoding="utf-8"))


def load_demo_goods():
    """{slug: (goods uz, goods ru)}. Search finds stores by these words, so a store without them is an error."""
    rows = list(csv.reader(DEMO_GOODS.read_text(encoding="utf-8-sig").splitlines(), delimiter=";"))
    if rows[0] != ["slug", "product_types_uz", "product_types_ru"]:
        raise CommandError(f"{DEMO_GOODS.name}: unexpected columns {rows[0]}")
    return {slug: (uz, ru) for slug, uz, ru in rows[1:]}


def hours_text(open_, close, lang):
    return f"Har kuni {open_}–{close}" if lang == "uz" else f"Ежедневно {open_}–{close}"


class Command(BaseCommand):
    help = "Create or refresh invented demo data (4 blocks, 12 floors, 60 stores, promotions, mall info)."

    @transaction.atomic
    def handle(self, *args, **options):
        mall = load_demo_mall()
        shops = mall["shops"]
        goods = load_demo_goods()
        missing = sorted({s["slug"] for s in shops} - goods.keys())
        if missing:  # never fall back to the category name: it hides the store from goods searches
            raise CommandError(f"{DEMO_GOODS.name} has no goods for: {', '.join(missing)}")

        buildings = {}
        for b in mall["buildings"]:
            buildings[b["code"]], _ = Building.objects.update_or_create(
                code=b["code"],
                defaults={"name_uz": b["name"]["uz"], "name_ru": b["name"]["ru"], "sort_order": b["sort_order"]},
            )

        categories = {}
        for c in mall["categories"]:
            categories[c["slug"]], _ = Category.objects.update_or_create(
                slug=c["slug"],
                defaults={"name_uz": c["name"]["uz"], "name_ru": c["name"]["ru"], "sort_order": c["sort_order"]},
            )

        floors = {}
        for code, building in buildings.items():
            for number in sorted({s["floor"] for s in shops if s["building"] == code}):
                floors[(code, number)], _ = Floor.objects.update_or_create(
                    building=building,
                    number=number,
                    defaults={
                        "name_uz": f"{number}-qavat",
                        "name_ru": f"{number}-й этаж",
                        "svg_file": f"{code}-{number}.svg",
                    },
                )

        # Demo data only: whatever is not part of the 3D mall goes (the old 3-floor demo with 21 stores).
        Store.objects.exclude(slug__in=[s["slug"] for s in shops]).delete()
        Zone.objects.exclude(code__in=[s["zone"] for s in shops]).delete()
        Floor.objects.exclude(pk__in=[f.pk for f in floors.values()]).delete()
        Category.objects.exclude(slug__in=categories).delete()

        stores = {}
        for s in shops:
            floor = floors[(s["building"], s["floor"])]
            zone, _ = Zone.objects.update_or_create(code=s["zone"], defaults={"floor": floor})
            category = categories[s["category"]]
            building_uz = buildings[s["building"]].name_uz
            building_ru = buildings[s["building"]].name_ru
            store, _ = Store.objects.update_or_create(
                slug=s["slug"],
                defaults={
                    "name": s["name"],
                    "zone": zone,
                    "description_uz": f"{s['name']} — {building_uz} bloki, {s['floor']}-qavatdagi demo doʻkon "
                    f"({s['area_m2']} m²). Maʼlumot oʻylab topilgan.",
                    "description_ru": f"{s['name']} — демо-магазин в блоке {building_ru}, {s['floor']}-й этаж "
                    f"({s['area_m2']} м²). Данные вымышлены.",
                    "product_types_uz": goods[s["slug"]][0],
                    "product_types_ru": goods[s["slug"]][1],
                    "working_hours_uz": hours_text(s["open"], s["close"], "uz"),
                    "working_hours_ru": hours_text(s["open"], s["close"], "ru"),
                    "phone": s["phone"],
                    "telegram": s["telegram"],
                    "is_published": True,
                    "is_demo": True,
                },
            )
            store.categories.set([category])
            stores[s["slug"]] = store

        now = timezone.now()
        promotions = [
            # (title uz, title ru, conditions uz, conditions ru, start offset, end offset, store slug)
            ("Yangi yil chegirmalari", "Новогодние скидки",
             "Butun markazda 50% gacha chegirma.", "Скидки до 50% во всём центре.", -3, 20, None),
            ("Lola Qadam: -30%", "Lola Qadam: -30%",
             "Qishki poyabzalga 30% chegirma.", "Скидка 30% на зимнюю обувь.", -1, 10, "lola-qadam"),
            ("Oqtosh Beauty: ikkinchisi sovgʻa", "Oqtosh Beauty: второй в подарок",
             "Ikkita mahsulot olsangiz, arzonrogʻi sovgʻa.", "При покупке двух товаров более дешёвый в подарок.",
             -2, 5, "oqtosh-beauty"),
            ("Elektronika haftaligi", "Неделя электроники",
             "Elektronikaga 20% chegirma (hali boshlanmagan).", "Скидка 20% на электронику (ещё не началась).",
             10, 17, "samo-tech"),
            ("Kuzgi savdo", "Осенняя распродажа",
             "Tugagan aksiya: saytda koʻrinmasligi kerak.", "Завершённая акция: не должна быть видна на сайте.",
             -30, -5, "bahor-moda"),
        ]
        Promotion.objects.exclude(title_uz__in=[p[0] for p in promotions]).delete()  # promotions of the old demo
        for title_uz, title_ru, cond_uz, cond_ru, start, end, store_slug in promotions:
            Promotion.objects.update_or_create(
                title_uz=title_uz,
                defaults={
                    "title_ru": title_ru,
                    "conditions_uz": cond_uz,
                    "conditions_ru": cond_ru,
                    "starts_at": now + timedelta(days=start),
                    "ends_at": now + timedelta(days=end),
                    "store": stores[store_slug] if store_slug else None,
                    "is_published": True,
                    "is_demo": True,
                },
            )

        MallInfo(
            name="Asadbek",
            address_uz="Toshkent sh., Demo koʻchasi, 1 (oʻylab topilgan manzil)",
            address_ru="г. Ташкент, ул. Демо, 1 (вымышленный адрес)",
            working_hours_uz="Har kuni 10:00–22:00",
            working_hours_ru="Ежедневно 10:00–22:00",
            phone="+998 71 000-00-00",
            telegram="",
            is_demo=True,
        ).save()

        if options["verbosity"] > 0:
            self.stdout.write(
                self.style.SUCCESS(
                    f"Demo data ready: {Floor.objects.count()} floors, {Zone.objects.count()} zones, "
                    f"{Store.objects.count()} stores, {Promotion.objects.count()} promotions."
                )
            )
