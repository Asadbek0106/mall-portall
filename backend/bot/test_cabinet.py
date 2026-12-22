"""The tenant cabinet in the Mini App (bot/cabinet.py).

These tests protect the security boundary: without Telegram's signature nothing opens, a tenant never sees or changes
another store, and nothing but a price reaches the site before a content manager approves it (TZ 5, PRD U9).
"""
import time
from datetime import date, timedelta
from unittest import mock

from django.contrib.auth.models import User
from django.core.cache import cache
from django.core.management import call_command
from django.test import TestCase, override_settings
from django.utils import timezone

from catalog.models import Product, Store
from promotions.models import Promotion

from .models import BotUser, Submission, TenantInvite
from .review import approve, reject
from .tests import TOKEN, init_data

API = "/api/telegram/cabinet"


@override_settings(TELEGRAM_BOT_TOKEN=TOKEN)
class CabinetTestCase(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("seed_demo", verbosity=0)
        cls.store = Store.objects.get(slug="lola-beauty")
        cls.other = Store.objects.exclude(pk=cls.store.pk).first()
        cls.manager = User.objects.create_user("manager")
        cls.tenant = BotUser.objects.create(telegram_id=42, language="uz", tenant_store=cls.store)
        BotUser.objects.create(telegram_id=43, language="uz")  # a customer
        cls.mine = Product.objects.create(store=cls.store, name="Atir", price=100000, is_published=True)
        cls.theirs = Product.objects.create(store=cls.other, name="Begona", price=5000, is_published=True)
        start = timezone.make_aware(timezone.datetime(2027, 1, 1))
        cls.promo = Promotion.objects.create(
            store=cls.store, title_uz="Eski", title_ru="Старая", conditions_uz="Shart", conditions_ru="Условие",
            starts_at=start, ends_at=start + timedelta(days=10), is_published=True,
        )
        cls.their_promo = Promotion.objects.create(
            store=cls.other, title_uz="Begona aksiya", starts_at=start, ends_at=start + timedelta(days=1), is_published=True
        )

    def setUp(self):
        cache.clear()  # rate-limit counters

    def call(self, method, path="", data=None, init=None):
        headers = {"X-Telegram-Init-Data": init_data(user_id=42) if init is None else init}
        kwargs = {} if data is None else {"data": data, "content_type": "application/json"}
        return getattr(self.client, method)(f"{API}{path}", headers=headers, **kwargs)


class CabinetAccessTests(CabinetTestCase):
    CALLS = [
        ("get", ""), ("patch", "/store"), ("post", "/products"), ("patch", "/products/{product}"),
        ("post", "/promotions"), ("patch", "/promotions/{promo}"), ("get", "/requests"),
    ]

    def codes(self, init):
        ids = {"product": self.mine.pk, "promo": self.promo.pk}
        return {
            self.call(method, path.format(**ids), None if method == "get" else {}, init=init).status_code
            for method, path in self.CALLS
        }

    def test_every_call_needs_telegrams_signature(self):
        self.assertEqual(self.codes(""), {401})
        self.assertEqual(self.codes(init_data(token="1:forged", user_id=42)), {401})
        self.assertEqual(self.codes(init_data(user_id=42, auth_date=int(time.time()) - 2 * 86400)), {401})
        self.assertEqual(self.codes(init_data(user_id=43).replace("+43", "+42")), {401})  # signed for 43, changed to 42

    @override_settings(TELEGRAM_BOT_TOKEN="")
    def test_closed_when_the_bot_is_off(self):
        self.assertEqual(self.codes(init_data(token="", user_id=42)), {401})

    def test_a_customer_and_an_unknown_person_are_refused(self):
        self.assertEqual(self.codes(init_data(user_id=43)), {403})
        self.assertEqual(self.codes(init_data(user_id=999)), {403})
        self.assertFalse(BotUser.objects.filter(telegram_id=999).exists())
        self.assertFalse(Submission.objects.exists())

    def test_unlinking_closes_the_cabinet_at_once(self):
        self.assertEqual(self.call("get").status_code, 200)
        BotUser.objects.filter(pk=self.tenant.pk).update(tenant_store=None)
        self.assertEqual(self.codes(init_data(user_id=42)), {403})

    def test_the_answer_is_never_cached(self):
        self.assertEqual(self.call("get")["Cache-Control"], "no-store")
        self.assertEqual(self.call("get", init="")["Cache-Control"], "no-store")

    def test_the_limit_is_per_tenant(self):
        BotUser.objects.create(telegram_id=44, tenant_store=self.other)
        with mock.patch.dict("bot.cabinet.TenantThrottle.THROTTLE_RATES", {"cabinet": "2/min"}):
            self.assertEqual([self.call("get").status_code for _ in range(3)], [200, 200, 429])
            self.assertEqual(self.call("get", init=init_data(user_id=44)).status_code, 200)

    def test_forged_calls_are_limited_too(self):
        with mock.patch.dict("bot.cabinet.ScopedRateThrottle.THROTTLE_RATES", {"cabinet_forged": "2/min"}):
            self.assertEqual([self.call("get", init="x").status_code for _ in range(3)], [401, 401, 429])
            self.assertEqual(self.call("get").status_code, 200)  # junk from the same address does not lock tenants out

    def test_a_hash_with_strange_characters_is_refused_not_a_crash(self):
        self.assertEqual(self.codes("auth_date=1&hash=%C3%A9"), {401})

    def test_a_slow_bot_reply_does_not_give_access_back(self):
        """Staff unlink the tenant while the bot waits for Telegram; the bot's own save must not undo it."""
        from .handlers import handle_update
        from .tests import FakeClient, press

        class SlowClient(FakeClient):
            def call(client, method, **params):
                BotUser.objects.filter(pk=self.tenant.pk).update(tenant_store=None)
                return super().call(method, **params)

        handle_update(press("t:addp", user_id=42), SlowClient())
        self.assertIsNone(BotUser.objects.get(pk=self.tenant.pk).tenant_store)

    def test_the_mini_app_check_says_who_is_a_tenant(self):
        for user_id, expected in ((42, True), (43, False), (999, False)):
            response = self.client.post(
                "/api/telegram/miniapp", {"init_data": init_data(user_id=user_id)}, content_type="application/json"
            )
            self.assertEqual(response.json()["tenant"], expected)


class CabinetReadTests(CabinetTestCase):
    def test_only_the_own_store_is_shown(self):
        data = self.call("get").json()
        self.assertEqual(data["store"]["name"], self.store.name)
        self.assertIn("Atir", [p["name"] for p in data["products"]])
        self.assertNotIn("Begona", [p["name"] for p in data["products"]])
        self.assertNotIn("Begona aksiya", [p["title_uz"] for p in data["promotions"]])

    def test_a_promotion_shows_its_last_day_not_the_next_midnight(self):
        promo = next(p for p in self.call("get").json()["promotions"] if p["id"] == self.promo.pk)
        self.assertEqual((promo["start"], promo["end"]), ("2027-01-01", "2027-01-10"))

    def test_history_has_own_requests_with_the_reason_and_pages(self):
        Submission.objects.create(store=self.other, kind=Submission.PRODUCT_NEW, payload={"name": "Boshqa"})
        for n in range(21):
            Submission.objects.create(store=self.store, kind=Submission.PRODUCT_NEW, payload={"name": f"M{n}"})
        reject(Submission.objects.get(payload__name="M20"), self.manager, "Rasm kerak")
        first, second = self.call("get", "/requests").json(), self.call("get", "/requests?page=2").json()
        self.assertEqual((len(first["results"]), first["has_more"]), (20, True))
        self.assertEqual(([r["what"] for r in second["results"]], second["has_more"]), (["M0"], False))
        self.assertEqual((first["results"][0]["status"], first["results"][0]["review_note"]), ("rejected", "Rasm kerak"))
        for page in ("0", "-1", "x", "²", "999999999"):
            self.assertEqual(self.call("get", f"/requests?page={page}").status_code, 200, page)


class CabinetChangeTests(CabinetTestCase):
    def test_another_stores_rows_cannot_be_changed(self):
        self.assertEqual(self.call("patch", f"/products/{self.theirs.pk}", {"price": 1}).status_code, 404)
        self.assertEqual(self.call("patch", f"/promotions/{self.their_promo.pk}", {"title_uz": "X"}).status_code, 404)
        self.theirs.refresh_from_db()
        self.assertEqual(self.theirs.price, 5000)
        self.assertFalse(Submission.objects.exists())

    def test_a_new_product_waits_for_approval(self):
        response = self.call("post", "/products", {"name": " Krem ", "price": 45000, "is_published": True, "store": self.other.pk})
        self.assertEqual((response.status_code, response.json()), (201, {"sent": 1}))
        self.assertFalse(Product.objects.filter(name="Krem").exists())  # TZ 5: not public before approval
        sub = Submission.objects.get()
        self.assertEqual((sub.store, sub.sender, sub.author, sub.status), (self.store, self.tenant, None, Submission.PENDING))
        approve(sub, self.manager)
        self.assertTrue(Product.objects.filter(name="Krem", store=self.store, price=45000, in_stock=True).exists())

    def test_a_bad_product_is_refused(self):
        for data in ({}, {"name": " "}, {"name": "x" * 121}, {"name": "A", "price": -1}, {"name": "A", "price": 2**31},
                     {"name": "A", "price": "arzon"}, []):
            self.assertEqual(self.call("post", "/products", data).status_code, 400, data)
        self.assertFalse(Submission.objects.exists())

    def test_price_changes_at_once_and_stock_waits(self):
        response = self.call("patch", f"/products/{self.mine.pk}", {"price": 90000, "in_stock": False, "name": "Boshqa nom"})
        self.assertEqual(response.json(), {"sent": 1, "price_changed": True})
        self.mine.refresh_from_db()
        self.assertEqual((self.mine.name, self.mine.price, self.mine.in_stock), ("Atir", 90000, True))
        price = Submission.objects.get(kind=Submission.PRODUCT_PRICE)
        self.assertEqual((price.status, price.payload, price.sender), (Submission.APPLIED, {"old": 100000, "new": 90000}, self.tenant))
        stock = Submission.objects.get(kind=Submission.PRODUCT_STOCK)
        self.assertEqual((stock.status, stock.payload), (Submission.PENDING, {"in_stock": False}))

    def test_too_many_waiting_requests_stop_new_ones_but_not_the_price(self):
        with mock.patch("bot.cabinet.MAX_PENDING", 1):
            self.assertEqual(self.call("post", "/products", {"name": "A"}).status_code, 201)
            self.assertEqual(self.call("post", "/products", {"name": "B"}).status_code, 409)
            url = f"/products/{self.mine.pk}"
            self.assertEqual(self.call("patch", url, {"price": 1, "in_stock": False}).status_code, 409)
            self.mine.refresh_from_db()
            self.assertEqual(self.mine.price, 100000)  # all or nothing
            self.assertEqual(self.call("patch", url, {"price": 1}).status_code, 200)

    def test_a_price_can_be_hidden_and_the_same_values_send_nothing(self):
        url = f"/products/{self.mine.pk}"
        self.assertEqual(self.call("patch", url, {"price": 100000, "in_stock": True}).json(), {"sent": 0, "price_changed": False})
        self.assertFalse(Submission.objects.exists())
        self.call("patch", url, {"price": None})
        self.mine.refresh_from_db()
        self.assertIsNone(self.mine.price)

    def test_contacts_wait_for_approval_and_carry_only_the_change(self):
        response = self.call("patch", "/store", {
            "phone": "+998 90 111 22 33", "telegram": self.store.telegram, "working_hours_uz": "09:00–21:00", "name": "Yangi nom",
        })
        self.assertEqual(response.json(), {"sent": 1})
        sub = Submission.objects.get()
        self.assertEqual((sub.kind, set(sub.payload)), (Submission.STORE_INFO, {"phone", "working_hours_uz"}))
        self.store.refresh_from_db()
        self.assertNotEqual(self.store.phone, "+998 90 111 22 33")
        approve(sub, self.manager)
        self.store.refresh_from_db()
        self.assertEqual((self.store.phone, self.store.working_hours_uz), ("+998 90 111 22 33", "09:00–21:00"))

    def test_bad_contacts_are_refused_before_they_reach_the_moderator(self):
        for data in ({"phone": "abc"}, {"telegram": "https://evil.example"}, {"telegram": "@lola"}):
            self.assertEqual(set(self.call("patch", "/store", data).json()), set(data))
        self.assertEqual(self.call("patch", "/store", {}).json(), {"sent": 0})
        self.assertFalse(Submission.objects.exists())

    def test_a_promotion_in_two_languages_waits_and_is_created_on_approval(self):
        response = self.call("post", "/promotions", {
            "title_uz": "Chegirma 20%", "conditions_uz": "Hamma kremlarga", "title_ru": "Скидка 20%",
            "start": "2027-03-01", "end": "2027-03-05",
        })
        self.assertEqual(response.status_code, 201)
        self.assertFalse(Promotion.objects.filter(title_uz="Chegirma 20%").exists())
        approve(Submission.objects.get(), self.manager)
        promo = Promotion.objects.get(title_uz="Chegirma 20%")
        self.assertEqual((promo.title_ru, promo.conditions_ru, promo.store), ("Скидка 20%", "Hamma kremlarga", self.store))
        self.assertEqual(timezone.localtime(promo.ends_at).date(), date(2027, 3, 6))  # the 5th is included

    def test_a_promotion_edit_carries_only_the_change(self):
        url = f"/promotions/{self.promo.pk}"
        same = {"title_uz": "Eski", "title_ru": "Старая", "conditions_uz": "Shart", "conditions_ru": "Условие",
                "start": "2027-01-01", "end": "2027-01-10"}
        self.assertEqual(self.call("patch", url, same).json(), {"sent": 0})
        self.assertEqual(self.call("patch", url, {**same, "title_ru": "Новая", "conditions_uz": "", "end": "2027-01-12"}).json(), {"sent": 1})
        sub = Submission.objects.get()
        self.assertEqual(sub.payload, {"lang": "uz", "ru": {"title": "Новая"}, "uz": {"conditions": ""}, "end": "12.01.2027"})
        self.assertEqual(sub.before, {"ru": {"title": "Старая"}, "uz": {"conditions": "Shart"}, "end": "10.01.2027"})
        approve(sub, self.manager)
        self.promo.refresh_from_db()
        self.assertEqual((self.promo.title_uz, self.promo.title_ru, self.promo.conditions_uz, self.promo.conditions_ru),
                         ("Eski", "Новая", "", "Условие"))
        self.assertEqual(timezone.localtime(self.promo.ends_at).date(), date(2027, 1, 13))

    def test_a_promotion_that_ends_before_it_starts_is_refused(self):
        response = self.call("post", "/promotions", {"title_uz": "X", "start": "2027-01-10", "end": "2027-01-01"})
        self.assertEqual((response.status_code, set(response.json())), (400, {"end"}))
        # On an edit the day that was not sent keeps its current value (starts 2027-01-01).
        self.assertEqual(self.call("patch", f"/promotions/{self.promo.pk}", {"end": "2026-12-30"}).status_code, 400)
        self.assertEqual(self.call("patch", f"/promotions/{self.promo.pk}", {"title_uz": ""}).status_code, 400)
        self.assertEqual(self.call("patch", f"/promotions/{self.promo.pk}", {"end": "9999-12-31"}).status_code, 400)
        self.assertFalse(Submission.objects.exists())

    def test_the_code_from_the_staff_panel_opens_the_cabinet(self):
        from .handlers import handle_update
        from .tests import FakeClient, message

        new = init_data(user_id=77)
        self.assertEqual(self.call("get", init=new).status_code, 403)
        BotUser.objects.create(telegram_id=77, language="uz")
        invite = TenantInvite.objects.create(store=self.other)
        handle_update(message(f"/ijarachi {invite.code}", user_id=77), FakeClient())
        self.assertEqual(self.call("get", init=new).json()["store"]["name"], self.other.name)
