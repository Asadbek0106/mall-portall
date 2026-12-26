"""Bot tests. No token and no network: a fake client records what the bot would send to Telegram."""
from datetime import timedelta
from types import SimpleNamespace
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.db import transaction
from django.test import TestCase, override_settings
from django.utils import timezone

from catalog.models import Product, Store
from promotions.models import Promotion

from . import notify, search
from .handlers import handle_update
from .models import BotUser, Submission, TenantInvite
from .review import ReviewError, approve, reject
from .telegram import TelegramError
from .texts import MENU_KEYS, TEXTS


class FakeClient:
    def __init__(self):
        self.calls = []

    def call(self, method, **params):
        self.calls.append((method, params))
        return {}

    def messages(self):
        return [p for m, p in self.calls if m == "sendMessage"]

    def last(self):
        return self.messages()[-1]

    def texts(self):
        return "\n".join(p["text"] for p in self.messages())

    def buttons(self):
        markup = self.last().get("reply_markup") or {}
        return [b for row in markup.get("inline_keyboard", []) for b in row]


# ---------- search: the same cases as frontend/lib/search.test.ts ----------

class Cat(SimpleNamespace):
    pass


def fake_store(slug, name, cats, uz="", ru=""):
    s = SimpleNamespace(slug=slug, name=name, product_types_uz=uz, product_types_ru=ru)
    s.categories = SimpleNamespace(all=lambda: cats)
    return s


POYABZAL = Cat(name_uz="Poyabzal", name_ru="Обувь")
BOLALAR = Cat(name_uz="Bolalar kiyimi", name_ru="Детская одежда")
STORES = [
    fake_store("nur", "Nur Poyabzal", [POYABZAL], "Erkaklar va ayollar poyabzali", "Мужская и женская обувь"),
    fake_store("kichik", "Kichik Dunyo", [BOLALAR], "Bolalar kiyimi va o'yinchoqlar", "Детская одежда и игрушки"),
    fake_store("oq", "Oq Qadam", [POYABZAL, BOLALAR], "Sport va bolalar poyabzali", "Спортивная и детская обувь"),
    fake_store("nozone", "No Zone", []),
]

# The site must give the same stores in the same order: MALL and CASES are repeated in frontend/lib/search.test.ts.
MALL_CATEGORIES = {
    "elektronika": Cat(name_uz="Elektronika", name_ru="Электроника"),
    "kiyim": Cat(name_uz="Kiyim", name_ru="Одежда"),
    "kosmetika": Cat(name_uz="Kosmetika", name_ru="Косметика"),
    "poyabzal": Cat(name_uz="Poyabzal", name_ru="Обувь"),
}
MALL = [
    fake_store("bahor-beauty", "Bahor Beauty", [MALL_CATEGORIES["kosmetika"]], "Atir, tana spreyi", "Духи, спрей для тела"),
    fake_store("bahor-tech", "Bahor Tech", [MALL_CATEGORIES["elektronika"]], "Telefon, quloqchin", "Телефон, наушники"),
    fake_store("ipak-beauty", "Ipak Beauty", [MALL_CATEGORIES["kosmetika"]], "Shampun, soch yogʻi", "Шампунь, масло для волос"),
    fake_store("ipak-qadam", "Ipak Qadam", [MALL_CATEGORIES["poyabzal"]], "Klassik tufli, charm kamar", "Классические туфли, кожаный ремень"),
    fake_store("kamalak-moda", "Kamalak Moda", [MALL_CATEGORIES["kiyim"]], "Koʻylak, futbolka", "Платье, футболка"),
    fake_store("lola-beauty", "Lola Beauty", [MALL_CATEGORIES["kosmetika"]], "Lak, gel-lak, qoʻl kremi", "Лак, гель-лак, крем для рук"),
    fake_store("lola-qadam", "Lola Qadam", [MALL_CATEGORIES["poyabzal"]], "Qishki etik, krossovka", "Зимние сапоги, кроссовки"),
    fake_store("samo-moda", "Samo Moda", [MALL_CATEGORIES["kiyim"]], "Jinsi shim, kofta, kamar", "Джинсы, кофта, ремень"),
    fake_store("samo-qadam", "Samo Qadam", [MALL_CATEGORIES["poyabzal"]], "Yugurish krossovkasi, tufli", "Беговые кроссовки, туфли"),
    fake_store("zilol-beauty", "Zilol Beauty", [MALL_CATEGORIES["kosmetika"]], "Arab atiri, xushboʻy sham", "Арабские духи, ароматическая свеча"),
]
CASES = [  # query, slugs in order, approximate
    ("etik", ["lola-qadam"], False),
    ("lak", ["lola-beauty"], False),
    ("gel-lak", ["lola-beauty"], False),
    ("sham", ["zilol-beauty", "ipak-beauty"], False),
    ("krossovka", ["lola-qadam", "samo-qadam"], False),
    ("oyoq", ["ipak-qadam", "lola-qadam", "samo-qadam"], False),
    ("oyoq k", ["ipak-qadam", "lola-qadam", "samo-qadam"], False),
    ("oyoq kiy", ["ipak-qadam", "lola-qadam", "samo-qadam"], False),
    ("oyoq kiyim", ["ipak-qadam", "lola-qadam", "samo-qadam"], False),
    ("oyoq kiyimi", ["ipak-qadam", "lola-qadam", "samo-qadam"], False),
    ("oyoq kiyimlar", ["ipak-qadam", "lola-qadam", "samo-qadam"], False),
    ("Оёқ кийим", ["ipak-qadam", "lola-qadam", "samo-qadam"], False),
    ("qishki oyoq kiyim", ["lola-qadam"], False),
    ("oyoq krem", [], False),
    ("kiyim", ["kamalak-moda", "samo-moda"], False),
    ("obuv", ["ipak-qadam", "lola-qadam", "samo-qadam"], False),
    ("bahortech", ["bahor-tech"], False),
    ("bahort", ["bahor-tech"], False),
    ("bahor teh", ["bahor-tech"], True),
    ("teh", [], False),
    ("teh bor", [], False),
    ("kamar", ["ipak-qadam", "samo-moda"], False),
    ("remen", ["ipak-qadam", "samo-moda"], False),
    ("rimen", ["ipak-qadam", "samo-moda"], True),
    ("-", [], False),
]


def found(query):
    return [s.slug for s in search.search_stores(STORES, query)[0]]


class SearchTests(TestCase):
    """Protects PRD M1/U2 in the bot: the bot finds what the site finds."""

    def test_normalize(self):
        self.assertEqual(search.normalize("  O‘YINCHOQ  "), "oyinchoq")
        self.assertEqual(search.normalize("oʻyinchoq"), search.normalize("o'yinchoq"))
        self.assertEqual(search.normalize("Детская   ОДЕЖДА"), "детская одежда")

    def test_exact_matches(self):
        self.assertEqual(len(found("")), 4)
        self.assertEqual(found("nur"), ["nur"])
        self.assertEqual(found("oʻyinchoq"), ["kichik"])
        self.assertEqual(found("обувь"), ["nur", "oq"])
        self.assertEqual(found("sport bolalar"), ["oq"])
        self.assertEqual(found("televizor"), [])

    def test_typos_and_cyrillic(self):
        self.assertEqual(search.edit_distance("poaybzal", "poyabzal"), 1)
        self.assertEqual(search.edit_distance("kosmetka", "kosmetika"), 1)
        stores, approximate = search.search_stores(STORES, "poyabzl")
        self.assertEqual([s.slug for s in stores], ["nur", "oq"])
        self.assertTrue(approximate)
        self.assertEqual(search.search_stores(STORES, "kichik")[1], False)
        self.assertEqual(found("nar"), [])
        self.assertEqual(search.cyrillic_to_latin("пойабзал"), "poyabzal")
        self.assertIsNone(search.cyrillic_to_latin("nur"))
        self.assertEqual(found("ўйинчоқ"), ["kichik"])
        self.assertEqual(found("нур"), ["nur"])

    def test_word_starts_order_and_spelling(self):
        for query, slugs, approximate in CASES:
            with self.subTest(query=query):
                stores, near = search.search_stores(MALL, query)
                self.assertEqual(([s.slug for s in stores], near), (slugs, approximate))


# ---------- the bot on the demo mall ----------

USER_ID = 5001


def message(text, user_id=USER_ID, chat_type="private"):
    return {"update_id": 1, "message": {"from": {"id": user_id}, "chat": {"id": user_id, "type": chat_type}, "text": text}}


def press(data, user_id=USER_ID):
    return {
        "update_id": 1,
        "callback_query": {"id": "cb", "from": {"id": user_id}, "data": data, "message": {"chat": {"id": user_id, "type": "private"}}},
    }


@override_settings(SITE_URL="https://mall.example", BOT_UPDATES_PER_MINUTE=1000)
class BotTestCase(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("seed_demo", verbosity=0)

    def setUp(self):
        self.client_ = FakeClient()

    def send(self, update):
        handle_update(update, self.client_)
        return self.client_

    def uz_user(self, user_id=USER_ID):
        return BotUser.objects.create(telegram_id=user_id, language="uz")


class CustomerTests(BotTestCase):
    def test_start_asks_language_then_shows_the_seven_menu_items(self):
        self.send(message("/start"))
        self.assertIn("Tilni tanlang", self.client_.last()["text"])
        self.send(press("lang:ru"))
        self.assertEqual(BotUser.objects.get(telegram_id=USER_ID).language, "ru")
        keyboard = self.client_.last()["reply_markup"]["keyboard"]
        labels = [b["text"] for row in keyboard for b in row]
        # TZ 4: Найти магазин, Карта этажей, Акции, О нас, Адрес и часы, Связаться, Язык
        self.assertEqual(labels, [TEXTS["ru"][k] for k in MENU_KEYS])

    def test_every_menu_item_answers(self):
        self.uz_user()
        for key in MENU_KEYS:
            before = len(self.client_.messages())
            self.send(message(TEXTS["uz"][key]))
            self.assertGreater(len(self.client_.messages()), before, key)

    def test_search_by_goods_in_cyrillic_lists_stores_with_block_and_floor(self):
        self.uz_user()
        self.send(message("пойабзал"))
        self.assertIn("Topildi: 12", self.client_.last()["text"])
        self.assertTrue(all("bloki" in b["text"] for b in self.client_.buttons() if b["callback_data"].startswith("st:")))

    def test_about_says_one_mall_with_blocks(self):
        """One mall with blocks inside, not "4 buildings" (developer, 2026-12-26)."""
        self.uz_user()
        self.send(message(TEXTS["uz"]["menu_about"]))
        text = self.client_.last()["text"]
        self.assertIn("bitta savdo markazi: 4 ta blok", text)
        self.assertNotIn("bino", text.lower())

    def test_about_in_russian_says_one_mall_with_blocks(self):
        BotUser.objects.create(telegram_id=USER_ID, language="ru")
        self.send(message(TEXTS["ru"]["menu_about"]))
        text = self.client_.last()["text"]
        self.assertIn("один торговый центр. Блоков: 4", text)
        self.assertNotIn("корпус", text.lower())

    def test_no_bot_text_calls_the_blocks_buildings(self):
        for lang in ("uz", "ru"):
            for key, value in TEXTS[lang].items():
                self.assertNotRegex(value.lower(), r"bino|корпус|здани", f"{lang}.{key}")

    def test_search_pages(self):
        self.uz_user()
        self.send(message("poyabzal"))
        self.assertIn("1/2", self.client_.last()["text"])
        self.send(press("q:2"))
        self.assertIn("2/2", self.client_.last()["text"])

    def test_category_button_lists_its_stores(self):
        self.uz_user()
        self.send(message(TEXTS["uz"]["menu_find"]))
        self.assertIn("cat:kafe:1", [b["callback_data"] for b in self.client_.buttons()])
        self.send(press("cat:kafe:1"))
        self.assertIn("Kafe: 12 ta", self.client_.last()["text"])

    def test_store_card_links_to_the_site_map_of_that_store(self):
        """TZ 8: going from the bot to the site shows the right store on the map."""
        self.uz_user()
        store = Store.objects.get(slug="lola-beauty")
        self.send(press(f"st:{store.id}"))
        card = self.client_.last()
        self.assertIn("Lola Beauty", card["text"])
        self.assertIn("Chinor bloki, 3-qavat", card["text"])
        urls = {b["text"]: b.get("web_app", {}).get("url") or b.get("url") for b in self.client_.buttons()}
        self.assertEqual(urls[TEXTS["uz"]["btn_on_map"]], "https://mall.example/uz/map?building=B&floor=3&store=lola-beauty")
        self.assertEqual(urls[TEXTS["uz"]["btn_on_site"]], "https://mall.example/uz/stores/lola-beauty")
        map_button = next(b for b in self.client_.buttons() if b["text"] == TEXTS["uz"]["btn_on_map"])
        self.assertIn("web_app", map_button)  # opens as a Mini App inside Telegram

    @override_settings(SITE_URL="")
    def test_without_a_site_address_no_broken_links(self):
        self.uz_user()
        store = Store.objects.get(slug="lola-beauty")
        self.send(press(f"st:{store.id}"))
        self.assertIn(TEXTS["uz"]["no_site"], self.client_.last()["text"])

    def test_unpublished_store_is_not_shown(self):
        self.uz_user()
        store = Store.objects.get(slug="lola-beauty")
        store.is_published = False
        store.save()
        self.send(message("Lola Beauty"))
        self.assertNotIn("Lola Beauty", str(self.client_.buttons()))
        before = len(self.client_.messages())
        self.send(press(f"st:{store.id}"))
        self.assertEqual(len(self.client_.messages()), before)

    def test_promotions_only_active_ones(self):
        self.uz_user()
        self.send(message(TEXTS["uz"]["menu_promos"]))
        text = self.client_.last()["text"]
        self.assertIn("Lola Qadam", text)
        self.assertNotIn("Elektronika haftaligi", text)  # not started yet
        self.assertNotIn("Kuzgi savdo", text)  # ended

    def test_text_from_the_database_is_escaped(self):
        self.uz_user()
        store = Store.objects.get(slug="lola-beauty")
        store.description_uz = "<b>bold</b> & <script>"
        store.save()
        self.send(press(f"st:{store.id}"))
        self.assertIn("&lt;b&gt;bold&lt;/b&gt; &amp; &lt;script&gt;", self.client_.last()["text"])

    def test_groups_are_ignored(self):
        self.send(message("/start", chat_type="group"))
        self.assertEqual(self.client_.calls, [])

    @override_settings(BOT_UPDATES_PER_MINUTE=3)
    def test_flood_is_limited(self):
        self.uz_user(user_id=777)
        for _ in range(6):
            self.send(message("nur", user_id=777))
        texts = [p["text"] for p in self.client_.messages()]
        self.assertEqual(sum(TEXTS["uz"]["too_fast"] in x for x in texts), 1)
        self.assertEqual(len(texts), 3 * 2 + 1)  # 3 searches (no result: 2 messages each) + 1 warning


class TenantTests(BotTestCase):
    def link(self, slug="lola-beauty", user_id=USER_ID):
        self.uz_user(user_id)
        invite = TenantInvite.objects.create(store=Store.objects.get(slug=slug))
        self.send(message(f"/ijarachi {invite.code.lower()}", user_id=user_id))
        return invite

    def test_code_links_once(self):
        invite = self.link()
        self.assertEqual(BotUser.objects.get(telegram_id=USER_ID).tenant_store.slug, "lola-beauty")
        self.uz_user(user_id=999)
        self.send(message(f"/ijarachi {invite.code}", user_id=999))
        self.assertIn(TEXTS["uz"]["tenant_bad_code"], self.client_.last()["text"])

    def test_the_tenant_menu_opens_the_cabinet_as_a_mini_app(self):
        with self.settings(SITE_URL="https://mall.example"):
            self.link()
        cabinet = [b for b in self.client_.buttons() if "web_app" in b]
        self.assertEqual([b["web_app"]["url"] for b in cabinet], ["https://mall.example/uz/cabinet"])

    def test_no_cabinet_button_without_a_public_address(self):
        with self.settings(SITE_URL="http://localhost:3000"):  # Telegram refuses such a button
            self.link()
        self.assertFalse([b for b in self.client_.buttons() if "web_app" in b])

    def test_expired_code_is_refused(self):
        self.uz_user()
        invite = TenantInvite.objects.create(store=Store.objects.get(slug="lola-beauty"), expires_at=timezone.now() - timedelta(minutes=1))
        self.send(message(f"/ijarachi {invite.code}"))
        self.assertIsNone(BotUser.objects.get(telegram_id=USER_ID).tenant_store)

    def test_customer_cannot_use_tenant_actions(self):
        self.uz_user()
        self.send(press("t:addp"))
        self.assertIn(TEXTS["uz"]["t_not_tenant"], self.client_.last()["text"])

    def add_product(self):
        self.send(press("t:addp"))
        self.send(message("Lab boʻyogʻi"))
        self.send(message("85 000"))
        self.send(press("t:stk:1"))
        self.send(press("t:send"))

    def test_new_product_waits_for_admin_then_is_public(self):
        self.link()
        self.add_product()
        sub = Submission.objects.get()
        self.assertEqual((sub.kind, sub.status), (Submission.PRODUCT_NEW, Submission.PENDING))
        self.assertEqual(sub.payload, {"name": "Lab boʻyogʻi", "price": 85000, "in_stock": True})
        self.assertFalse(Product.objects.exists())  # TZ 5: nothing public before approval
        admin = get_user_model().objects.create_superuser("admin", "a@example.com", "x")
        approve(sub, admin)
        product = Product.objects.get()
        self.assertTrue(product.is_published)
        self.assertEqual(Submission.objects.get().reviewed_by, admin)
        with self.assertRaises(ReviewError):
            approve(Submission.objects.get(), admin)

    def test_price_change_is_immediate_and_logged(self):
        """PRD U9: the shop sets its own price without approval; the change is still in the history."""
        self.link()
        product = Product.objects.create(store=Store.objects.get(slug="lola-beauty"), name="Krem", price=100, is_published=True)
        self.send(press(f"t:price:{product.id}"))
        self.send(message("120000"))
        product.refresh_from_db()
        self.assertEqual(product.price, 120000)
        sub = Submission.objects.get()
        self.assertEqual((sub.kind, sub.status, sub.payload), (Submission.PRODUCT_PRICE, Submission.APPLIED, {"old": 100, "new": 120000}))

    def test_tenant_cannot_touch_another_shops_product(self):
        self.link()
        other = Product.objects.create(store=Store.objects.get(slug="samo-tech"), name="Telefon", price=1, is_published=True)
        self.send(press(f"t:price:{other.id}"))
        self.send(press(f"t:stock:{other.id}"))
        self.assertFalse(Submission.objects.exists())
        self.assertIn(TEXTS["uz"]["t_not_tenant"], self.client_.last()["text"])

    def test_new_promotion_flow_and_approval(self):
        self.link()
        start = timezone.localdate() + timedelta(days=1)
        end = start + timedelta(days=9)
        self.send(press("t:addpr"))
        self.send(message("Bayram chegirmasi"))
        self.send(message("Hamma kremlarga −20%"))
        self.send(message("31.02.2026"))
        self.assertIn(TEXTS["uz"]["t_bad_date"], self.client_.last()["text"])
        self.send(message(start.strftime("%d.%m.%Y")))
        self.send(message((start - timedelta(days=1)).strftime("%d.%m.%Y")))
        self.assertIn(TEXTS["uz"]["t_bad_range"], self.client_.last()["text"])
        self.send(message(end.strftime("%d.%m.%Y")))
        self.assertIn("Bayram chegirmasi", self.client_.last()["text"])
        self.send(press("t:send"))
        sub = Submission.objects.get(kind=Submission.PROMO_NEW)
        admin = get_user_model().objects.create_superuser("admin", "a@example.com", "x")
        approve(sub, admin)
        promo = Promotion.objects.get(title_uz="Bayram chegirmasi")
        self.assertEqual(promo.title_ru, "Bayram chegirmasi")  # filled until the admin translates it
        self.assertEqual(timezone.localtime(promo.ends_at).date(), end + timedelta(days=1))  # the end day is included
        self.assertEqual(promo.store.slug, "lola-beauty")

    def test_promotion_edit_and_rejection(self):
        self.link(slug="lola-qadam")
        promo = Promotion.objects.get(store__slug="lola-qadam")
        self.send(press(f"t:e:{promo.id}"))
        self.send(press(f"t:ef:{promo.id}:title"))
        self.send(message("Yangi sarlavha"))
        self.send(press("t:send"))
        sub = Submission.objects.get(kind=Submission.PROMO_EDIT)
        admin = get_user_model().objects.create_superuser("admin", "a@example.com", "x")
        reject(sub, admin, "Matn aniq emas")
        promo.refresh_from_db()
        self.assertNotEqual(promo.title_uz, "Yangi sarlavha")
        self.send(press("t:hist"))
        self.assertIn("rad etildi", self.client_.last()["text"])
        self.assertIn("Matn aniq emas", self.client_.last()["text"])

    def test_a_menu_tap_ends_an_unfinished_dialog(self):
        self.link()
        self.send(press("t:addp"))
        self.send(message(TEXTS["uz"]["menu_promos"]))
        self.assertEqual(BotUser.objects.get(telegram_id=USER_ID).state, "")


@override_settings(TELEGRAM_BOT_TOKEN="test-token", TELEGRAM_WEBHOOK_SECRET="s3cret")
class WebhookTests(TestCase):
    url = "/api/telegram/webhook"

    def test_wrong_or_missing_secret_is_refused(self):
        self.assertEqual(self.client.post(self.url, "{}", content_type="application/json").status_code, 403)
        response = self.client.post(
            self.url, "{}", content_type="application/json", HTTP_X_TELEGRAM_BOT_API_SECRET_TOKEN="wrong"
        )
        self.assertEqual(response.status_code, 403)

    def test_right_secret_is_accepted(self):
        response = self.client.post(self.url, "{}", content_type="application/json", HTTP_X_TELEGRAM_BOT_API_SECRET_TOKEN="s3cret")
        self.assertEqual(response.status_code, 200)

    def test_get_is_not_allowed(self):
        self.assertEqual(self.client.get(self.url).status_code, 405)

    @override_settings(TELEGRAM_BOT_TOKEN="")
    def test_off_without_a_token(self):
        self.assertEqual(self.client.post(self.url, "{}", content_type="application/json").status_code, 404)


# ---------- Mini App (TZ 6: Telegram authorization checked on the server) ----------

import json as _json  # noqa: E402
import time as _time  # noqa: E402
from urllib.parse import urlencode  # noqa: E402

from .miniapp import sign, validate_init_data  # noqa: E402

TOKEN = "123456:TEST-token"


def init_data(token=TOKEN, user_id=42, language_code="ru", auth_date=None, **extra):
    fields = {
        "auth_date": str(auth_date or int(_time.time())),
        "query_id": "AAH",
        "user": _json.dumps({"id": user_id, "first_name": "Ali", "language_code": language_code}),
        **extra,
    }
    fields["hash"] = sign(fields, token)
    return urlencode(fields)


class InitDataTests(TestCase):
    def test_known_answer(self):
        """Pins the algorithm (key "WebAppData" over the token, then the sorted key=value lines)."""
        import hashlib
        import hmac

        secret = hmac.new(b"WebAppData", TOKEN.encode(), hashlib.sha256).digest()
        expected = hmac.new(secret, b"a=1\nb=2", hashlib.sha256).hexdigest()
        self.assertEqual(sign({"b": "2", "a": "1"}, TOKEN), expected)

    def test_genuine_data_gives_the_user(self):
        self.assertEqual(validate_init_data(init_data(), TOKEN)["id"], 42)

    def test_other_fields_like_signature_are_part_of_the_check(self):
        data = init_data(signature="abc")
        self.assertEqual(validate_init_data(data, TOKEN)["id"], 42)
        self.assertIsNone(validate_init_data(data.replace("signature=abc", "signature=abd"), TOKEN))

    def test_rejects_forged_changed_old_or_broken_data(self):
        self.assertIsNone(validate_init_data(init_data(token="999:other"), TOKEN))
        self.assertIsNone(validate_init_data(init_data().replace("%22id%22%3A+42", "%22id%22%3A+43"), TOKEN))
        self.assertIsNone(validate_init_data(init_data(auth_date=int(_time.time()) - 2 * 86400), TOKEN))
        self.assertIsNone(validate_init_data("", TOKEN))
        self.assertIsNone(validate_init_data("not a query", TOKEN))
        self.assertIsNone(validate_init_data(init_data(), ""))


@override_settings(TELEGRAM_BOT_TOKEN=TOKEN)
class MiniAppViewTests(TestCase):
    url = "/api/telegram/miniapp"

    def post(self, data):
        return self.client.post(self.url, {"init_data": data}, content_type="application/json")

    def test_language_from_the_bot_choice_first(self):
        BotUser.objects.create(telegram_id=42, language="uz")
        response = self.post(init_data(language_code="ru"))
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"language": "uz", "tenant": False})

    def test_language_from_telegram_when_the_bot_was_not_used(self):
        self.assertEqual(self.post(init_data(language_code="ru")).json()["language"], "ru")
        self.assertEqual(self.post(init_data(language_code="en")).json()["language"], "uz")
        self.assertFalse(BotUser.objects.exists())  # nothing is stored

    def test_forged_data_is_refused(self):
        self.assertEqual(self.post(init_data(token="1:x")).status_code, 403)
        self.assertEqual(self.client.post(self.url, {"init_data": 5}, content_type="application/json").status_code, 403)

    @override_settings(TELEGRAM_BOT_TOKEN="")
    def test_off_without_a_token(self):
        self.assertEqual(self.post(init_data()).status_code, 404)

    def test_the_shared_anonymous_limit_does_not_block_mini_app_users(self):
        # All calls come from the Next.js server's address; the public 120/min limit would block every Mini App
        # user once the site's own pages used it up. Only the separate "miniapp" ceiling applies.
        from unittest import mock

        from django.core.cache import cache
        from rest_framework.throttling import AnonRateThrottle, ScopedRateThrottle

        cache.clear()
        with mock.patch.object(AnonRateThrottle, "THROTTLE_RATES", {"anon": "1/min"}), \
                mock.patch.object(ScopedRateThrottle, "THROTTLE_RATES", {"miniapp": "3/min"}):
            self.client.get("/api/stores")  # the site's own call uses up the public limit
            codes = [self.post(init_data()).status_code for _ in range(4)]
        self.assertEqual(codes, [200, 200, 200, 429])


class MenuButtonTests(TestCase):
    """TZ 4: the map opens as a Mini App from the bot's menu button."""

    def test_https_site_gets_a_mini_app_button(self):
        from .handlers import menu_button, setup_menu_button

        button = menu_button("https://mall.example")
        self.assertEqual((button["type"], button["text"]), ("web_app", "📱 Mini App"))  # like screenshot A2
        self.assertEqual(button["web_app"]["url"], "https://mall.example/uz")
        self.assertIsNone(menu_button("http://localhost:3000"))
        client = FakeClient()
        with self.settings(SITE_URL="https://mall.example"):
            self.assertTrue(setup_menu_button(client))
        self.assertEqual(client.calls[0][0], "setChatMenuButton")
        with self.settings(SITE_URL=""):
            self.assertFalse(setup_menu_button(FakeClient()))


class OldPressTests(BotTestCase):
    """Bug 2026-12-17: Telegram refused answerCallbackQuery ("query is too old") and the press was lost."""

    def test_a_press_is_handled_even_when_telegram_refuses_the_answer(self):
        from .telegram import TelegramError

        class Refusing(FakeClient):
            def call(self, method, **params):
                if method == "answerCallbackQuery":
                    raise TelegramError("answerCallbackQuery: Bad Request: query is too old")
                return super().call(method, **params)

        self.uz_user()
        client = Refusing()
        handle_update(press("cat:kafe:1"), client)
        self.assertIn("Kafe: 12 ta", client.last()["text"])


class AnalyticsFromBotTests(BotTestCase):
    """TZ 3: bot searches and card views count in the same report as the site's (channel 'bot')."""

    def test_search_card_and_promotions_are_counted_once(self):
        from analytics.models import Event

        self.uz_user()
        self.send(message("kafe"))
        self.send(press("q:2"))  # another page of the same search is not a new search
        store = Store.objects.get(slug="lola-beauty")
        self.send(press(f"st:{store.id}"))
        self.send(message(TEXTS["uz"]["menu_promos"]))
        self.assertEqual(list(Event.objects.filter(kind="search").values_list("query", "channel")), [("kafe", "bot")])
        self.assertEqual(Event.objects.get(kind="store_view").store, store)
        self.assertEqual(Event.objects.filter(kind="promo_view").count(), 1)


@override_settings(TELEGRAM_BOT_TOKEN="1:test")
class DecisionMessageTests(BotTestCase):
    """The tenant hears about the decision without opening the request list (developer, 2026-12-22)."""

    def setUp(self):
        super().setUp()
        self.store, self.other = Store.objects.all()[:2]
        self.tenant = BotUser.objects.create(telegram_id=USER_ID, language="uz", tenant_store=self.store)
        self.admin = get_user_model().objects.create_user("boss")
        notify._client = None
        fake = patch.object(notify, "BotClient", lambda: self.client_)
        fake.start()
        self.addCleanup(fake.stop)
        self.addCleanup(setattr, notify, "_client", None)
        self.client_.token = "1:test"

    def request(self, **values):
        data = {"sender": self.tenant, "kind": Submission.PRODUCT_NEW, "payload": {"name": "Krossovka <b>", "price": 1}, **values}
        return Submission.objects.create(store=self.store, **data)

    def decide(self, action, *args):
        with self.captureOnCommitCallbacks(execute=True):
            action(*args)
        notify._sender.submit(lambda: None).result(timeout=5)  # the real thread; wait until it is done
        return self.client_.messages()

    def test_approval_and_refusal_with_the_reason_reach_the_sender(self):
        [yes] = self.decide(approve, self.request(), self.admin)
        self.assertEqual(yes["chat_id"], USER_ID)
        self.assertEqual(yes["text"], "✅ <b>Soʻrovingiz tasdiqlandi</b>\nYangi mahsulot: Krossovka &lt;b&gt;")
        self.tenant.language = "ru"
        self.tenant.save()
        no = self.decide(reject, self.request(), self.admin, "Нет <фото>")[-1]
        self.assertEqual(
            no["text"], "❌ <b>Ваша заявка отклонена</b>\nНовый товар: Krossovka &lt;b&gt;\nПричина: Нет &lt;фото&gt;"
        )

    def test_contacts_have_no_subject(self):
        [sent] = self.decide(approve, self.request(kind=Submission.STORE_INFO, payload={"phone": "+998901234567"}), self.admin)
        self.assertEqual(sent["text"], "✅ <b>Soʻrovingiz tasdiqlandi</b>\nKontaktlar")

    def test_nobody_else_gets_it(self):
        for store in (None, self.other):  # unlinked, or moved to another store after sending
            self.tenant.tenant_store = store
            self.tenant.save()
            sub = self.request()
            self.assertEqual(self.decide(reject, sub, self.admin, "x"), [])
        self.assertEqual(self.decide(reject, self.request(sender=None), self.admin, "x"), [])

    def test_a_telegram_failure_does_not_undo_the_decision(self):
        def blocked(method, **params):
            raise TelegramError("Forbidden: bot was blocked by the user")

        self.client_.call = blocked
        sub = self.request()
        with self.assertLogs("bot.notify", "WARNING") as logs:
            self.decide(approve, sub, self.admin)
        self.assertIn("bot was blocked", logs.output[0])
        sub.refresh_from_db()
        self.assertEqual(sub.status, Submission.APPROVED)

    def test_an_undone_decision_sends_nothing(self):
        sub = self.request()
        with self.captureOnCommitCallbacks(execute=True) as callbacks:
            try:
                with transaction.atomic():
                    approve(sub, self.admin)
                    raise RuntimeError
            except RuntimeError:
                pass
        self.assertEqual((callbacks, self.client_.messages()), ([], []))
