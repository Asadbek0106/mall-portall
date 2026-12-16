"""Fill the database with INVENTED demo data for the "Asadbek" mall.

Safe to run many times: records are matched by slug/code/number and updated, never duplicated.
Promotion dates are set relative to "now", so after a few weeks re-run the command to refresh them.
No user accounts are created here: make an admin with `python manage.py createsuperuser`.
"""
from datetime import timedelta

from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from catalog.models import Category, Floor, Store, Zone
from mallinfo.models import MallInfo
from promotions.models import Promotion

FLOORS = [
    (1, "1-qavat", "1-й этаж"),
    (2, "2-qavat", "2-й этаж"),
    (3, "3-qavat", "3-й этаж"),
]
ZONES_PER_FLOOR = 8

CATEGORIES = [
    ("poyabzal", "Poyabzal", "Обувь"),
    ("kosmetika", "Kosmetika", "Косметика"),
    ("bolalar", "Bolalar kiyimi", "Детская одежда"),
    ("ayollar", "Ayollar kiyimi", "Женская одежда"),
    ("erkaklar", "Erkaklar kiyimi", "Мужская одежда"),
]

# (slug, name, floor, zone number, categories, product types uz, product types ru)
STORES = [
    ("nur-poyabzal", "Nur Poyabzal", 1, 1, ["poyabzal"], "Erkaklar va ayollar poyabzali", "Мужская и женская обувь"),
    ("zarif-kosmetika", "Zarif Kosmetika", 1, 2, ["kosmetika"], "Parfyumeriya, teri parvarishi", "Парфюмерия, уход за кожей"),
    ("bolajon", "Bolajon", 1, 3, ["bolalar"], "0–12 yosh bolalar kiyimi", "Одежда для детей 0–12 лет"),
    ("mehr", "Mehr Ayollar kiyimi", 1, 4, ["ayollar"], "Koʻylak, kostyum, sumka", "Платья, костюмы, сумки"),
    ("sado", "Sado Erkaklar kiyimi", 1, 5, ["erkaklar"], "Kostyum, koʻylak, galstuk", "Костюмы, рубашки, галстуки"),
    ("oq-qadam", "Oq Qadam", 1, 6, ["poyabzal", "bolalar"], "Sport va bolalar poyabzali", "Спортивная и детская обувь"),
    ("gulchehra-kosmetika", "Gulchehra Kosmetika", 1, 8, ["kosmetika"], "Dekorativ kosmetika", "Декоративная косметика"),
    ("yulduz", "Yulduz Ayollar kiyimi", 2, 1, ["ayollar"], "Kundalik va kechki kiyim", "Повседневная и вечерняя одежда"),
    ("kichik-dunyo", "Kichik Dunyo", 2, 2, ["bolalar"], "Bolalar kiyimi va oʻyinchoqlar", "Детская одежда и игрушки"),
    ("safo-poyabzal", "Safo Poyabzal", 2, 3, ["poyabzal"], "Klassik poyabzal", "Классическая обувь"),
    ("bahor-kosmetika", "Bahor Kosmetika", 2, 4, ["kosmetika"], "Tabiiy kosmetika", "Натуральная косметика"),
    ("qalam", "Qalam Erkaklar kiyimi", 2, 5, ["erkaklar"], "Jinsi, kurtka", "Джинсы, куртки"),
    ("nilufar", "Nilufar Ayollar kiyimi", 2, 6, ["ayollar"], "Milliy liboslar", "Национальная одежда"),
    ("mitti-bolalar", "Mitti Bolalar", 2, 7, ["bolalar"], "Chaqaloqlar uchun", "Для малышей"),
    ("sharq", "Sharq Erkaklar kiyimi", 3, 1, ["erkaklar"], "Klassik kostyumlar", "Классические костюмы"),
    ("lola-kosmetika", "Lola Kosmetika", 3, 2, ["kosmetika"], "Soch parvarishi", "Уход за волосами"),
    ("tong-poyabzal", "Tong Poyabzal", 3, 3, ["poyabzal"], "Qishki poyabzal", "Зимняя обувь"),
    ("oltin", "Oltin Ayollar kiyimi", 3, 4, ["ayollar"], "Palto va kurtka", "Пальто и куртки"),
    ("chaqqon-bolalar", "Chaqqon Bolalar", 3, 6, ["bolalar"], "Bolalar sport kiyimi", "Детская спортивная одежда"),
    ("ziyo-poyabzal", "Ziyo Poyabzal", 3, 7, ["poyabzal"], "Sport poyabzali", "Спортивная обувь"),
    ("hilol", "Hilol Erkaklar kiyimi", 3, 8, ["erkaklar"], "Koʻylak va shim", "Рубашки и брюки"),
]


def zone_code(floor, number):
    return f"zone-{floor}-{number:02d}"


def demo_phone(floor, number):
    return f"+998 71 000-{floor:02d}-{number:02d}"


class Command(BaseCommand):
    help = "Create or refresh invented demo data (3 floors, 21 stores, promotions, mall info)."

    @transaction.atomic
    def handle(self, *args, **options):
        floors = {}
        for number, name_uz, name_ru in FLOORS:
            floor, _ = Floor.objects.update_or_create(
                number=number,
                defaults={"name_uz": name_uz, "name_ru": name_ru, "svg_file": f"floor-{number}.svg"},
            )
            floors[number] = floor
            for z in range(1, ZONES_PER_FLOOR + 1):
                Zone.objects.update_or_create(code=zone_code(number, z), defaults={"floor": floor})

        categories = {}
        for order, (slug, name_uz, name_ru) in enumerate(CATEGORIES):
            categories[slug], _ = Category.objects.update_or_create(
                slug=slug, defaults={"name_uz": name_uz, "name_ru": name_ru, "sort_order": order}
            )

        stores = {}
        for slug, name, floor, zone_no, cats, types_uz, types_ru in STORES:
            store, _ = Store.objects.update_or_create(
                slug=slug,
                defaults={
                    "name": name,
                    "zone": Zone.objects.get(code=zone_code(floor, zone_no)),
                    "description_uz": f"{name} — {floor}-qavatdagi demo doʻkon. Maʼlumot oʻylab topilgan.",
                    "description_ru": f"{name} — демо-магазин на {floor}-м этаже. Данные вымышлены.",
                    "product_types_uz": types_uz,
                    "product_types_ru": types_ru,
                    "working_hours_uz": "Har kuni 10:00–22:00",
                    "working_hours_ru": "Ежедневно 10:00–22:00",
                    "phone": demo_phone(floor, zone_no),
                    "telegram": "",
                    "is_published": True,
                },
            )
            store.categories.set([categories[c] for c in cats])
            stores[slug] = store

        now = timezone.now()
        promotions = [
            # (title uz, title ru, conditions uz, conditions ru, start offset, end offset, store slug)
            ("Yangi yil chegirmalari", "Новогодние скидки",
             "Butun markazda 50% gacha chegirma.", "Скидки до 50% во всём центре.", -3, 20, None),
            ("Nur Poyabzal: -30%", "Nur Poyabzal: -30%",
             "Qishki poyabzalga 30% chegirma.", "Скидка 30% на зимнюю обувь.", -1, 10, "nur-poyabzal"),
            ("Zarif: ikkinchisi sovgʻa", "Zarif: второй в подарок",
             "Ikkita mahsulot olsangiz, arzonrogʻi sovgʻa.", "При покупке двух товаров более дешёвый в подарок.",
             -2, 5, "zarif-kosmetika"),
            ("Bolalar haftaligi", "Детская неделя",
             "Bolalar kiyimiga 20% chegirma (hali boshlanmagan).", "Скидка 20% на детскую одежду (ещё не началась).",
             10, 17, "kichik-dunyo"),
            ("Kuzgi savdo", "Осенняя распродажа",
             "Tugagan aksiya: saytda koʻrinmasligi kerak.", "Завершённая акция: не должна быть видна на сайте.",
             -30, -5, "safo-poyabzal"),
        ]
        for title_uz, title_ru, cond_uz, cond_ru, start, end, store_slug in promotions:
            Promotion.objects.update_or_create(
                title_uz=title_uz,
                defaults={
                    "title_ru": title_ru,
                    "conditions_uz": cond_uz,
                    "conditions_ru": cond_ru,
                    "starts_at": now + timedelta(days=start),
                    "ends_at": now + timedelta(days=end),
                    "store": stores.get(store_slug) if store_slug else None,
                    "is_published": True,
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
        ).save()

        if options["verbosity"] > 0:
            self.stdout.write(
                self.style.SUCCESS(
                    f"Demo data ready: {Floor.objects.count()} floors, {Zone.objects.count()} zones, "
                    f"{Store.objects.count()} stores, {Promotion.objects.count()} promotions."
                )
            )
