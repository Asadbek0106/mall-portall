"""Tests for the public API and the demo data.

Each test protects one promise from docs/PRD.md:
- unpublished stores never reach the site (PRD 10.4)
- every demo store is on exactly one map zone, so the map never highlights the wrong store (PRD M2)
- only active promotions are returned (PRD M3)
"""
import io
from datetime import timedelta

from django.core.exceptions import ValidationError
from django.core.management import CommandError, call_command
from django.test import TestCase
from django.utils import timezone

from accounts.testing import login_verified
from mallinfo.models import MallInfo
from promotions.models import Promotion

from .management.commands.seed_demo import load_demo_goods, load_demo_mall
from .models import Building, Category, Floor, Store, Zone


def make_store(slug, zone=None, published=True):
    store = Store.objects.create(
        slug=slug, name=slug.title(), zone=zone, is_published=published,
        description_uz="tavsif", description_ru="описание",
    )
    return store


class HealthTests(TestCase):
    def test_health_returns_ok_and_version(self):
        res = self.client.get("/health")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json()["status"], "ok")
        self.assertIn("version", res.json())


class StoreVisibilityTests(TestCase):
    def setUp(self):
        building = Building.objects.create(code="B", name_uz="Chinor", name_ru="Чинор")
        floor = Floor.objects.create(building=building, number=1, name_uz="1-qavat", name_ru="1-й этаж", svg_file="B-1.svg")
        self.zone_a = Zone.objects.create(floor=floor, code="B-1-01")
        self.zone_b = Zone.objects.create(floor=floor, code="B-1-02")
        self.visible = make_store("visible", zone=self.zone_a, published=True)
        self.hidden = make_store("hidden", zone=self.zone_b, published=False)

    def test_list_contains_only_published_stores(self):
        slugs = [s["slug"] for s in self.client.get("/api/stores").json()]
        self.assertEqual(slugs, ["visible"])

    def test_unpublished_store_detail_is_404(self):
        self.assertEqual(self.client.get("/api/stores/hidden").status_code, 404)
        self.assertEqual(self.client.get("/api/stores/visible").status_code, 200)

    def test_floor_map_does_not_reveal_unpublished_store(self):
        zones = self.client.get("/api/floors").json()[0]["zones"]
        by_code = {z["code"]: z["store"] for z in zones}
        self.assertEqual(by_code["B-1-01"], "visible")
        self.assertIsNone(by_code["B-1-02"])

    def test_floor_and_store_name_their_building(self):
        floor = self.client.get("/api/floors").json()[0]
        self.assertEqual(floor["building"], {"code": "B", "name": {"uz": "Chinor", "ru": "Чинор"}})
        self.assertEqual(self.client.get("/api/stores/visible").json()["building"], "B")

    def test_texts_come_in_both_languages(self):
        data = self.client.get("/api/stores/visible").json()
        self.assertEqual(data["description"], {"uz": "tavsif", "ru": "описание"})
        self.assertEqual(data["floor"], 1)
        self.assertEqual(data["zone"], "B-1-01")

    def test_store_without_zone_is_listed_without_map_position(self):
        make_store("no-zone", zone=None)
        item = next(s for s in self.client.get("/api/stores").json() if s["slug"] == "no-zone")
        self.assertIsNone(item["building"])
        self.assertIsNone(item["floor"])
        self.assertIsNone(item["zone"])


class ValidationTests(TestCase):
    def test_zone_code_must_match_svg_id_format(self):
        floor = Floor.objects.create(number=1, name_uz="1", name_ru="1", svg_file="floor-1.svg")
        with self.assertRaises(ValidationError):
            Zone(floor=floor, code="A1").full_clean()
        Zone(floor=floor, code="B-2-03").full_clean()  # <block>-<floor>-<nn>, as in the plan files

    def test_floor_number_is_unique_per_building_only(self):
        a = Building.objects.create(code="A", name="A")
        b = Building.objects.create(code="B", name="B")
        Floor.objects.create(building=a, number=1, name="1", svg_file="A-1.svg")
        Floor.objects.create(building=b, number=1, name="1", svg_file="B-1.svg")  # same number, other block: fine
        with self.assertRaises(Exception):
            Floor.objects.create(building=a, number=1, name="1", svg_file="A-1.svg")

    def test_telegram_accepts_username_but_not_links(self):
        store = Store(slug="s", name="S", telegram="good_shop")
        store.full_clean(exclude=["categories"])
        store.telegram = "https://evil.example/x"
        with self.assertRaises(ValidationError):
            store.full_clean(exclude=["categories"])

    def test_promotion_must_end_after_it_starts(self):
        now = timezone.now()
        promo = Promotion(title_uz="x", starts_at=now, ends_at=now - timedelta(days=1))
        with self.assertRaises(ValidationError):
            promo.full_clean()

    def test_mall_info_is_a_single_row(self):
        MallInfo(name="A", address_uz="a", working_hours_uz="w").save()
        MallInfo(name="B", address_uz="b", working_hours_uz="w").save()
        self.assertEqual(MallInfo.objects.count(), 1)
        self.assertEqual(MallInfo.load().name, "B")


class PromotionTests(TestCase):
    def setUp(self):
        now = timezone.now()
        self.store = make_store("shop")
        hidden_store = make_store("hidden-shop", published=False)

        def promo(title, start, end, published=True, store=None):
            return Promotion.objects.create(
                title_uz=title, title_ru=title, starts_at=now + timedelta(days=start),
                ends_at=now + timedelta(days=end), is_published=published, store=store,
            )

        promo("active", -1, 1, store=self.store)
        promo("mall-wide", -1, 1)
        promo("not-started", 1, 2)
        promo("expired", -3, -1)
        promo("unpublished", -1, 1, published=False)
        promo("of-hidden-store", -1, 1, store=hidden_store)

    def titles(self, url):
        return sorted(p["title"]["uz"] for p in self.client.get(url).json())

    def test_only_active_promotions_are_returned(self):
        self.assertEqual(self.titles("/api/promotions"), ["active", "mall-wide"])

    def test_store_detail_shows_only_its_active_promotions(self):
        promos = self.client.get("/api/stores/shop").json()["promotions"]
        self.assertEqual([p["title"]["uz"] for p in promos], ["active"])

    def test_promotion_disappears_when_it_ends(self):
        later = timezone.now() + timedelta(days=1, hours=1)
        self.assertFalse(Promotion.objects.active(now=later).filter(title_uz="active").exists())


class SeedDemoTests(TestCase):
    def test_seed_builds_the_3d_mall_and_puts_every_store_on_one_zone(self):
        call_command("seed_demo", verbosity=0)
        call_command("seed_demo", verbosity=0)  # running twice must not duplicate anything
        self.assertEqual(Building.objects.count(), 4)
        self.assertEqual(Floor.objects.count(), 12)
        self.assertEqual(Zone.objects.count(), 60)
        self.assertEqual(Store.objects.count(), 60)
        self.assertEqual(Category.objects.count(), 5)
        self.assertEqual(Promotion.objects.count(), 5)
        self.assertFalse(Store.objects.filter(zone__isnull=True).exists())
        self.assertTrue(all(s.categories.exists() for s in Store.objects.all()))

    def test_seed_matches_the_3d_data_shop_by_shop(self):
        """Sayt = 3D: the same shop is in the same block, floor and zone as in /3d (PRD M2: no wrong shop)."""
        call_command("seed_demo", verbosity=0)
        for shop in load_demo_mall()["shops"]:
            store = Store.objects.select_related("zone__floor__building").get(slug=shop["slug"])
            self.assertEqual(store.name, shop["name"])
            self.assertEqual(store.zone.code, shop["zone"])
            self.assertEqual(store.zone.floor.number, shop["floor"])
            self.assertEqual(store.zone.floor.building.code, shop["building"])
            self.assertEqual(store.zone.floor.svg_file, f"{shop['building']}-{shop['floor']}.svg")

    def test_seed_takes_goods_from_the_list_not_from_the_category_name(self):
        call_command("seed_demo", verbosity=0)
        goods = load_demo_goods()
        self.assertEqual(set(goods), {s["slug"] for s in load_demo_mall()["shops"]})
        for store in Store.objects.prefetch_related("categories"):
            self.assertEqual((store.product_types_uz, store.product_types_ru), goods[store.slug])
            category = store.categories.get()
            self.assertNotEqual(store.product_types_uz, category.name_uz)
        # the bot and the site find a store by what it sells
        self.assertEqual(Store.objects.get(slug="zilol-qadam").product_types_uz.split(", ")[-1], "patak")

    def test_seed_stops_when_a_store_has_no_goods(self):
        from unittest import mock

        from django.core.management.base import CommandError

        from .management.commands import seed_demo

        goods = load_demo_goods()
        goods.pop("zilol-qadam")
        with mock.patch.object(seed_demo, "load_demo_goods", return_value=goods):
            with self.assertRaisesMessage(CommandError, "zilol-qadam"):
                call_command("seed_demo", verbosity=0)
        self.assertFalse(Store.objects.exists())  # nothing half-written: the command is one transaction

    def test_seed_descriptions_speak_of_blocks(self):
        call_command("seed_demo", verbosity=0)
        store = Store.objects.get(slug="bahor-beauty")
        self.assertEqual(store.description_uz, "Bahor Beauty — Gulshan bloki, 1-qavatdagi demo doʻkon (72 m²). Maʼlumot oʻylab topilgan.")
        self.assertEqual(store.description_ru, "Bahor Beauty — демо-магазин в блоке Гулшан, 1-й этаж (72 м²). Данные вымышлены.")
        self.assertFalse(Store.objects.filter(description_uz__icontains="bino").exists())
        self.assertFalse(Store.objects.filter(description_ru__icontains="корпус").exists())

    def test_seed_removes_the_old_demo(self):
        old_floor = Floor.objects.create(number=1, name="1", svg_file="floor-1.svg")
        make_store("nur-poyabzal", zone=Zone.objects.create(floor=old_floor, code="zone-1-01"))
        call_command("seed_demo", verbosity=0)
        self.assertFalse(Store.objects.filter(slug="nur-poyabzal").exists())
        self.assertFalse(Floor.objects.filter(building__isnull=True).exists())

    def test_seed_promotions_cover_active_upcoming_and_expired(self):
        call_command("seed_demo", verbosity=0)
        self.assertEqual(len(self.client.get("/api/promotions").json()), 3)

    def test_mall_info_endpoint(self):
        self.assertEqual(self.client.get("/api/mall").status_code, 404)
        call_command("seed_demo", verbosity=0)
        data = self.client.get("/api/mall").json()
        self.assertEqual(data["name"], "Asadbek")
        self.assertIn("uz", data["address"])


class ApiDocsTests(TestCase):
    """Swagger UI and the OpenAPI schema: staff can always open them; anonymous users only if API_DOCS_PUBLIC."""

    def setUp(self):
        from django.contrib.auth import get_user_model

        self.staff = get_user_model().objects.create_user("staff", is_staff=True)

    def test_staff_can_open_schema_and_swagger(self):
        self.client.force_login(self.staff)
        schema = self.client.get("/api/schema/", HTTP_ACCEPT="application/vnd.oai.openapi+json")
        self.assertEqual(schema.status_code, 200)
        paths = schema.json()["paths"]
        for path in ["/api/stores", "/api/stores/{slug}", "/api/floors", "/api/promotions", "/api/mall"]:
            self.assertIn(path, paths)
        self.assertEqual(self.client.get("/api/docs/").status_code, 200)

    def test_anonymous_access_follows_setting(self):
        from django.conf import settings

        expected = 200 if settings.API_DOCS_PUBLIC else 403
        self.assertEqual(self.client.get("/api/schema/").status_code, expected)

    def test_schema_describes_bilingual_text(self):
        self.client.force_login(self.staff)
        schemas = self.client.get(
            "/api/schema/", HTTP_ACCEPT="application/vnd.oai.openapi+json"
        ).json()["components"]["schemas"]
        self.assertEqual(sorted(schemas["TranslatedText"]["properties"]), ["ru", "uz"])


class ContentCompletenessTests(TestCase):
    """PRD M5: the report names exactly the stores and fields that are missing."""

    def test_seed_data_is_complete(self):
        call_command("seed_demo", verbosity=0)
        out = io.StringIO()
        call_command("check_content", "--strict", stdout=out)
        self.assertIn("100%", out.getvalue())

    def test_reports_missing_fields_and_fails_in_strict_mode(self):
        floor = Floor.objects.create(number=1, name="1", svg_file="floor-1.svg")
        cat = Category.objects.create(slug="kiyim", name="Kiyim")
        full = make_store("full", zone=Zone.objects.create(floor=floor, code="f1-01"))
        full.categories.add(cat)
        full.phone = "+998 71 000-00-01"
        full.save()
        make_store("bare")
        make_store("hidden", published=False)  # unpublished stores are not checked
        out = io.StringIO()
        with self.assertRaises(CommandError):
            call_command("check_content", "--strict", stdout=out)
        report = out.getvalue()
        self.assertIn("Published stores: 2", report)
        self.assertIn("50%", report)
        self.assertIn("bare: missing category, floor, zone, phone", report)
        self.assertNotIn("full:", report)
        self.assertNotIn("hidden", report)


class ChangeLogAdminTests(TestCase):
    """PRD F6: admins see who changed what; nobody can edit or delete the log."""

    def test_log_is_visible_and_read_only(self):
        from django.contrib.admin.models import ADDITION, LogEntry
        from django.contrib.auth.models import User
        from django.contrib.contenttypes.models import ContentType

        admin_user = User.objects.create_superuser("boss", password=None)  # force_login, no password needed
        store = make_store("nur")
        entry = LogEntry.objects.create(
            user=admin_user, content_type=ContentType.objects.get_for_model(Store), object_id=str(store.pk),
            object_repr="Nur", action_flag=ADDITION, change_message="added",
        )
        login_verified(self.client, admin_user)
        self.assertContains(self.client.get("/admin/admin/logentry/"), "Nur")
        self.assertEqual(self.client.get("/admin/admin/logentry/add/").status_code, 403)
        self.assertEqual(self.client.post(f"/admin/admin/logentry/{entry.pk}/delete/").status_code, 403)
        self.assertTrue(LogEntry.objects.filter(pk=entry.pk).exists())


class FloorPlanAdminTests(TestCase):
    """An SVG plan reaches the public map as markup, so it may only come in through the panel's cleaner."""

    def test_django_admin_cannot_upload_a_plan(self):
        from django.contrib.auth.models import User
        from django.core.files.uploadedfile import SimpleUploadedFile

        from .models import Building, Floor

        floor = Floor.objects.create(building=Building.objects.create(code="T", name="T"), number=9, name="9",
                                     svg_file="floor-1.svg")
        login_verified(self.client, User.objects.create_superuser("boss", password=None))
        url = f"/admin/catalog/floor/{floor.pk}/change/"
        self.assertNotContains(self.client.get(url), 'name="plan"')
        evil = SimpleUploadedFile("p.svg", b'<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"/>',
                                  content_type="image/svg+xml")
        self.client.post(url, {"building": floor.building_id, "number": 9, "name_uz": "9", "svg_file": "floor-1.svg",
                               "plan": evil, "zones-TOTAL_FORMS": 0, "zones-INITIAL_FORMS": 0})
        floor.refresh_from_db()
        self.assertFalse(floor.plan)


class SeedApostropheTests(TestCase):
    """Uzbek Latin uses the letters ʻ (oʻ, gʻ) and ʼ (tutuq belgisi), never the ASCII quote.
    Mixed apostrophes look sloppy next to the UI texts and break exact search matches."""

    def test_seed_texts_use_uzbek_apostrophes(self):
        import re
        from pathlib import Path

        source = Path(__file__).parent.joinpath("management/commands/seed_demo.py").read_text(encoding="utf-8")
        self.assertEqual(re.findall(r"[A-Za-z]'[A-Za-z]+", source), [])
