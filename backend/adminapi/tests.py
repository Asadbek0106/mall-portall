"""Staff panel API (Stage 12). What these tests protect:
- only a superadmin / content manager / analyst who passed BOTH login steps gets in; tenants never (task 2026-12-18);
- each role sees exactly its modules (accounts/roles.py, unchanged);
- login is CSRF-protected and rate-limited; a stolen password alone cannot connect a second authenticator;
- every change is in the audit log with old -> new values;
- uploaded images and SVG plans are cleaned before saving.
"""
import io
import shutil
import tempfile

from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.contrib.sessions.models import Session
from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import Client, TestCase, override_settings
from django.utils import timezone
from django_otp.oath import TOTP
from django_otp.plugins.otp_static.models import StaticDevice
from django_otp.plugins.otp_totp.models import TOTPDevice
from PIL import Image

from accounts.models import TenantAccount
from accounts.roles import ANALYST, CONTENT_MANAGER, sync_roles
from analytics.models import Event
from audit.models import AuditEntry
from bot.models import BotUser, Submission, TenantInvite
from catalog.models import Building, Category, Floor, Product, Store, Zone
from mallinfo.models import MallInfo
from promotions.models import Promotion

User = get_user_model()
API = "/api/admin/"
PASSWORD = "Test-parol-2026!"
MEDIA = tempfile.mkdtemp(prefix="admin-media-")


def code_for(device):
    return str(TOTP(device.bin_key, device.step, device.t0, device.digits, device.drift).token()).zfill(device.digits)


def make_user(username, role=None, **extra):
    user = User.objects.create_user(username, password=PASSWORD, is_staff=True, **extra)
    if role == "superadmin":
        user.is_superuser = True
        user.save()
    elif role:
        user.groups.add(Group.objects.get(name=role))
    return user


def verified_client(user):
    """Logs in through the real API: password, then a TOTP code from a connected device."""
    client = Client()
    device = TOTPDevice.objects.create(user=user, name="Authenticator", confirmed=True)
    assert client.post(API + "auth/login", {"username": user.username, "password": PASSWORD}, content_type="application/json").status_code == 200
    response = client.post(API + "auth/otp/verify", {"code": code_for(device)}, content_type="application/json")
    assert response.status_code == 200, response.content
    return client


def png(size=(20, 10), fmt="PNG", **save):
    out = io.BytesIO()
    Image.new("RGB", size, (200, 120, 40)).save(out, format=fmt, **save)
    return out.getvalue()


class Base(TestCase):
    @classmethod
    def setUpTestData(cls):
        sync_roles()
        building = Building.objects.create(code="B", name="Chinor")
        cls.floor = Floor.objects.create(building=building, number=2, name="2-qavat", svg_file="B-2.svg")
        cls.zone = Zone.objects.create(floor=cls.floor, code="B-2-03")
        cls.category = Category.objects.create(slug="kiyim", name="Kiyim")
        cls.store = Store.objects.create(slug="demo-moda", name="Demo Moda", phone="+998 71 000-00-01", is_published=True, zone=cls.zone)
        cls.store.categories.add(cls.category)
        MallInfo.objects.create(name="Asadbek", address="Toshkent", working_hours="10:00–22:00")
        cls.superadmin = make_user("boss", "superadmin")
        cls.manager = make_user("manager", CONTENT_MANAGER)
        cls.analyst = make_user("analyst", ANALYST)
        cls.tenant = make_user("tenant")
        TenantAccount.objects.create(user=cls.tenant, store=cls.store)

    def setUp(self):
        cache.clear()  # login rate-limit counters


class NotificationTests(Base):
    """A request a tenant sends must be visible without opening Moderatsiya (developer, 2026-12-22)."""

    def test_counts_only_what_waits_and_names_the_newest(self):
        client = verified_client(self.manager)
        self.assertEqual(client.get(API + "notifications").json(), {"pending": 0, "news": 0, "latest": None})
        Submission.objects.create(store=self.store, kind=Submission.PRODUCT_NEW, payload={"name": "A"})
        newest = Submission.objects.create(store=self.store, kind=Submission.PROMO_NEW, payload={"title": "B"})
        data = client.get(API + "notifications").json()
        self.assertEqual(data, {"pending": 2, "news": 0, "latest": {"id": newest.pk, "store_name": "Demo Moda", "kind": "promo_new"}})
        client.post(f"{API}submissions/{newest.pk}/reject", {"reason": "Rasm kerak"}, content_type="application/json")
        self.assertEqual(client.get(API + "notifications").json()["pending"], 1)

    def test_every_kind_a_tenant_can_send_is_announced(self):
        """"Any request that needs a notice" (developer, 2026-12-22): a new kind added later must show up too."""
        client = verified_client(self.manager)
        for kind, _ in Submission.KINDS:
            applied = kind == Submission.PRODUCT_PRICE  # the only one without approval (PRD U9)
            sub = Submission.objects.create(
                store=self.store, kind=kind, payload={}, status=Submission.APPLIED if applied else Submission.PENDING
            )
            with self.subTest(kind=kind):
                data = client.get(API + "notifications").json()
                self.assertEqual((data["latest"]["id"], data["latest"]["kind"]), (sub.pk, kind))
        self.assertEqual((data["pending"], data["news"]), (len(Submission.KINDS) - 1, 1))

    def test_price_news_goes_away_only_for_the_one_who_looked(self):
        manager, boss = verified_client(self.manager), verified_client(self.superadmin)
        prices = [
            Submission.objects.create(store=self.store, kind=Submission.PRODUCT_PRICE, payload={}, status=Submission.APPLIED)
            for _ in range(3)
        ]

        def news(client):
            return client.get(API + "notifications").json()["news"]

        def seen(client, upto):
            return client.post(API + "notifications/seen", {"upto": upto}, content_type="application/json").status_code

        self.assertEqual((news(manager), news(boss)), (3, 3))
        self.assertEqual(seen(manager, prices[1].pk), 204)
        self.assertEqual((news(manager), news(boss)), (1, 3))
        seen(manager, prices[0].pk)  # an older page never brings news back
        self.assertEqual(news(manager), 1)
        seen(manager, 10**9)  # and nobody can hide changes that do not exist yet
        self.assertEqual(news(manager), 0)
        Submission.objects.create(store=self.store, kind=Submission.PRODUCT_PRICE, payload={}, status=Submission.APPLIED)
        self.assertEqual(news(manager), 1)
        self.assertEqual(seen(manager, "x"), 400)
        self.assertEqual(seen(verified_client(self.analyst), 1), 403)

    def test_a_price_row_says_which_product_and_both_prices(self):
        product = Product.objects.create(store=self.store, name="Krossovka", price=199000)
        for old, text in ((250000, "Krossovka: 250 000 → 199 000"), (None, "Krossovka: — → 199 000")):
            Submission.objects.create(
                store=self.store, kind=Submission.PRODUCT_PRICE, product=product,
                payload={"old": old, "new": 199000}, status=Submission.APPLIED,
            )
            rows = verified_client(self.manager).get(API + "submissions?status=applied").json()["results"]
            self.assertEqual(rows[0]["summary"], text)

    def test_asking_in_the_background_does_not_keep_the_session_alive(self):
        client = verified_client(self.manager)
        Session.objects.update(expire_date=timezone.now() + timezone.timedelta(hours=1))
        before = Session.objects.get().expire_date
        response = client.get(API + "notifications")
        self.assertEqual((response.status_code, "sessionid" in response.cookies), (200, False))
        self.assertEqual(Session.objects.get().expire_date, before)
        client.get(API + "me")  # a real page call does
        self.assertGreater(Session.objects.get().expire_date, before)


class AccessMatrixTests(Base):
    """Every module answers only to the roles from the developer's table (and PRD §16 A3, A4)."""

    URLS = [
        "stores", "buildings", "categories", "floors", "zones", "promotions", "submissions", "mall", "banners",
        "invites", "tenants", "users", "analytics", "analytics.csv", "audit", "dashboard",
        "notifications",
    ]
    ALLOWED = {
        "superadmin": set(URLS),
        "content_manager": set(URLS) - {"users", "analytics", "analytics.csv"},
        "analyst": {"analytics", "analytics.csv", "dashboard"},
    }

    def test_each_role_sees_exactly_its_modules(self):
        for role, user in (("superadmin", self.superadmin), ("content_manager", self.manager), ("analyst", self.analyst)):
            client = verified_client(user)
            for url in self.URLS:
                with self.subTest(role=role, url=url):
                    code = client.get(API + url).status_code
                    self.assertEqual(code, 200 if url in self.ALLOWED[role] else 403)

    def test_without_login_everything_is_closed(self):
        for url in self.URLS + ["me"]:
            with self.subTest(url=url):
                self.assertEqual(self.client.get(API + url).status_code, 403)

    def test_password_without_the_code_opens_nothing_but_me(self):
        TOTPDevice.objects.create(user=self.manager, name="Authenticator", confirmed=True)
        self.client.post(API + "auth/login", {"username": "manager", "password": PASSWORD}, content_type="application/json")
        me = self.client.get(API + "me").json()
        self.assertEqual((me["verified"], me["permissions"]), (False, []))
        for url in ("stores", "dashboard", "submissions"):
            self.assertEqual(self.client.get(API + url).status_code, 403)

    def test_a_tenant_cannot_log_in(self):
        response = self.client.post(API + "auth/login", {"username": "tenant", "password": PASSWORD}, content_type="application/json")
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.json()["code"], "no_panel_access")

    def test_a_tenant_session_from_django_admin_is_refused(self):
        self.client.force_login(self.tenant)
        self.assertEqual(self.client.get(API + "me").status_code, 403)

    def test_basic_auth_is_not_accepted(self):
        import base64

        header = "Basic " + base64.b64encode(f"boss:{PASSWORD}".encode()).decode()
        self.assertEqual(self.client.get(API + "stores", HTTP_AUTHORIZATION=header).status_code, 403)

    def test_analyst_cannot_write(self):
        client = verified_client(self.analyst)
        self.assertEqual(client.post(API + "stores", {"slug": "x", "name": "X"}, content_type="application/json").status_code, 403)
        self.assertFalse(Store.objects.filter(slug="x").exists())

    def test_dashboard_cards_follow_the_role(self):
        Event.objects.create(kind=Event.CONTACT_CLICK, contact="telegram")
        manager = verified_client(self.manager).get(API + "dashboard").json()["cards"]
        analyst = verified_client(self.analyst).get(API + "dashboard").json()["cards"]
        self.assertEqual(set(manager), {"active_promotions", "pending_moderation"})
        self.assertEqual(set(analyst), {"page_views", "searches", "store_views", "phone_clicks", "telegram_clicks"})
        self.assertEqual(analyst["telegram_clicks"], 1)


class LoginTests(Base):
    def login(self, client, username="manager", password=PASSWORD):
        return client.post(API + "auth/login", {"username": username, "password": password}, content_type="application/json")

    def test_first_login_connects_the_app_and_shows_recovery_codes_once(self):
        self.assertEqual(self.login(self.client).json(), {"otp": "setup"})
        setup = self.client.get(API + "auth/otp/setup").json()
        self.assertTrue(setup["otpauth_url"].startswith("otpauth://totp/"))
        self.assertIn("<svg", setup["qr_svg"])
        device = TOTPDevice.objects.get(user=self.manager)
        self.assertEqual(self.client.post(API + "auth/otp/confirm", {"code": "000000"}, content_type="application/json").status_code, 400)
        device.refresh_from_db()
        device.throttling_failure_count, device.throttling_failure_timestamp = 0, None
        device.save()
        codes = self.client.post(API + "auth/otp/confirm", {"code": code_for(device)}, content_type="application/json").json()["recovery_codes"]
        self.assertEqual(len(codes), 10)
        self.assertTrue(self.client.get(API + "me").json()["verified"])
        self.assertEqual(self.client.get(API + "stores").status_code, 200)
        # Next login: the code is required, and setup is closed (a stolen password cannot add a second app).
        other = Client()
        self.assertEqual(self.login(other).json(), {"otp": "required"})
        self.assertEqual(other.get(API + "auth/otp/setup").status_code, 409)

    def test_a_recovery_code_works_once(self):
        TOTPDevice.objects.create(user=self.manager, name="Authenticator", confirmed=True)
        from .auth import new_recovery_codes

        code = new_recovery_codes(self.manager)[0]
        first, second = Client(), Client()
        self.login(first)
        self.assertEqual(first.post(API + "auth/otp/verify", {"code": code}, content_type="application/json").status_code, 200)
        self.login(second)
        self.assertEqual(second.post(API + "auth/otp/verify", {"code": code}, content_type="application/json").status_code, 400)
        self.assertEqual(StaticDevice.objects.get(user=self.manager).token_set.count(), 9)

    def test_a_failed_login_says_why(self):
        # Developer's request 2026-12-19: the reason, not one shared answer (docs/decisions.md).
        self.assertEqual(self.login(self.client, password="wrong").json()["code"], "wrong_password")
        self.assertEqual(self.login(self.client, username="nobody").json()["code"], "unknown_user")
        self.manager.is_active = False
        self.manager.save()
        self.assertEqual(self.login(self.client).json()["code"], "inactive")
        self.assertEqual(self.login(self.client, password="wrong").json()["code"], "wrong_password")  # no hint without the password
        self.assertFalse(self.client.session.get("_auth_user_id"))

    def test_a_wrong_code_says_so(self):
        TOTPDevice.objects.create(user=self.manager, name="Authenticator", confirmed=True)
        self.login(self.client)
        response = self.client.post(API + "auth/otp/verify", {"code": "000000"}, content_type="application/json")
        self.assertEqual((response.status_code, response.json()["code"]), (400, "wrong_code"))

    def test_login_needs_the_csrf_token(self):
        client = Client(enforce_csrf_checks=True)
        self.assertEqual(self.login(client).status_code, 403)
        client.get(API + "auth/csrf")
        token = client.cookies["csrftoken"].value
        response = client.post(
            API + "auth/login", {"username": "manager", "password": PASSWORD}, content_type="application/json", HTTP_X_CSRFTOKEN=token
        )
        self.assertEqual(response.status_code, 200)

    def test_writes_need_the_csrf_token_after_login(self):
        client = Client(enforce_csrf_checks=True)
        client.get(API + "auth/csrf")
        device = TOTPDevice.objects.create(user=self.manager, name="Authenticator", confirmed=True)
        token = lambda: client.cookies["csrftoken"].value  # noqa: E731 - rotated at login
        client.post(API + "auth/login", {"username": "manager", "password": PASSWORD}, content_type="application/json", HTTP_X_CSRFTOKEN=token())
        client.post(API + "auth/otp/verify", {"code": code_for(device)}, content_type="application/json", HTTP_X_CSRFTOKEN=token())
        self.assertEqual(client.get(API + "stores").status_code, 200)
        body = {"slug": "new-shop", "name": "New", "categories": [self.category.pk]}
        self.assertEqual(client.post(API + "stores", body, content_type="application/json").status_code, 403)
        self.assertEqual(client.post(API + "stores", body, content_type="application/json", HTTP_X_CSRFTOKEN=token()).status_code, 201)

    @override_settings(ADMIN_LOGIN_MAX_ATTEMPTS=3)
    def test_password_guessing_is_limited(self):
        codes = [self.login(self.client, password="wrong").status_code for _ in range(4)]
        self.assertEqual(codes, [400, 400, 400, 429])

    def test_session_cookie_is_http_only(self):
        self.login(self.client)
        self.assertTrue(self.client.cookies["sessionid"]["httponly"])

    def test_logout_ends_the_session_and_is_logged(self):
        client = verified_client(self.manager)
        self.assertEqual(client.post(API + "auth/logout").status_code, 200)
        self.assertEqual(client.get(API + "stores").status_code, 403)
        self.assertTrue(AuditEntry.objects.filter(user=self.manager, action=AuditEntry.LOGOUT).exists())
        self.assertTrue(AuditEntry.objects.filter(user=self.manager, action=AuditEntry.LOGIN).exists())

    def test_password_change_checks_the_old_one_and_the_rules(self):
        client = verified_client(self.manager)
        url = API + "auth/password"
        self.assertEqual(client.post(url, {"old_password": "x", "new_password": "Yangi-parol-77!"}, content_type="application/json").status_code, 400)
        self.assertEqual(client.post(url, {"old_password": PASSWORD, "new_password": "123"}, content_type="application/json").status_code, 400)
        self.assertEqual(client.post(url, {"old_password": PASSWORD, "new_password": "Yangi-parol-77!"}, content_type="application/json").status_code, 200)
        self.assertEqual(client.get(API + "stores").status_code, 200)  # this session stays
        entry = AuditEntry.objects.get(action=AuditEntry.PASSWORD)
        self.assertNotIn("Yangi", str(entry.changes))  # the password itself is never logged

    def test_password_rule_failures_come_as_codes_for_the_panel_to_translate(self):
        # Django's messages are English in the uz locale ("This password is too common."); gap review #12.
        client = verified_client(self.manager)
        url = API + "auth/password"
        wrong_old = client.post(url, {"old_password": "x", "new_password": "Yangi-parol-77!"}, content_type="application/json")
        self.assertEqual(wrong_old.json(), {"old_password": ["wrong_old_password"]})
        short = client.post(url, {"old_password": PASSWORD, "new_password": "1234"}, content_type="application/json").json()
        self.assertIn("password_too_short:8", short["new_password"])
        self.assertIn("password_entirely_numeric", short["new_password"])
        self.assertIn("password_too_common", short["new_password"])
        similar = client.post(url, {"old_password": PASSWORD, "new_password": "manager2026"}, content_type="application/json").json()
        self.assertIn("password_too_similar:username", similar["new_password"])

    def test_new_recovery_codes_need_the_password_again(self):
        from django_otp.plugins.otp_static.models import StaticToken

        client = verified_client(self.manager)
        url = API + "auth/recovery-codes"
        self.assertEqual(client.post(url, {}, content_type="application/json").status_code, 400)
        wrong = client.post(url, {"password": "x"}, content_type="application/json")
        self.assertEqual((wrong.status_code, wrong.json()), (400, {"password": ["wrong_old_password"]}))
        self.assertFalse(StaticToken.objects.filter(device__user=self.manager).exists())
        right = client.post(url, {"password": PASSWORD}, content_type="application/json")
        self.assertEqual(len(right.json()["recovery_codes"]), 10)


@override_settings(MEDIA_ROOT=MEDIA)
class ContentTests(Base):
    @classmethod
    def tearDownClass(cls):
        super().tearDownClass()
        shutil.rmtree(MEDIA, ignore_errors=True)

    def setUp(self):
        super().setUp()
        self.api = verified_client(self.manager)

    def test_store_edit_is_logged_with_old_and_new_values(self):
        response = self.api.patch(API + f"stores/{self.store.pk}", {"phone": "+998 71 000-00-99", "description_ru": "Одежда"}, content_type="application/json")
        self.assertEqual(response.status_code, 200)
        entry = AuditEntry.objects.get(action=AuditEntry.UPDATE, object_type="catalog.store")
        self.assertEqual(entry.changes["phone"], ["+998 71 000-00-01", "+998 71 000-00-99"])
        self.assertEqual(entry.changes["description_ru"], [None, "Одежда"])  # an empty translation column is NULL
        self.assertNotIn("updated_at", entry.changes)
        self.assertEqual(entry.username, "manager")

    def test_store_validation_uses_the_model_rules(self):
        response = self.api.patch(API + f"stores/{self.store.pk}", {"telegram": "https://evil.example"}, content_type="application/json")
        self.assertEqual(response.status_code, 400)

    def test_store_filters(self):
        Store.objects.create(slug="hidden", name="Yashirin", is_published=False)
        names = lambda q: [s["name"] for s in self.api.get(API + "stores" + q).json()["results"]]  # noqa: E731
        self.assertEqual(names("?status=hidden"), ["Yashirin"])
        self.assertEqual(names(f"?floor={self.floor.pk}"), ["Demo Moda"])
        self.assertEqual(names("?category=kiyim"), ["Demo Moda"])
        self.assertEqual(names("?q=00-01"), ["Demo Moda"])
        self.assertEqual(names("?floor=abc"), [])

    def test_delete_is_logged_with_the_old_values(self):
        self.assertEqual(self.api.delete(API + f"stores/{self.store.pk}").status_code, 204)
        entry = AuditEntry.objects.get(action=AuditEntry.DELETE)
        self.assertEqual((entry.object_type, entry.object_id, entry.changes["name"]), ("catalog.store", str(self.store.pk), ["Demo Moda", None]))

    def test_photo_upload_keeps_only_clean_image_data(self):
        exif = Image.Exif()
        exif[0x010F] = "SecretCamera"
        out = io.BytesIO()
        Image.new("RGB", (30, 20)).save(out, format="JPEG", exif=exif.tobytes())
        upload = SimpleUploadedFile("photo.jpg", out.getvalue(), content_type="image/jpeg")
        response = self.api.post(API + f"stores/{self.store.pk}/photos", {"file": upload})
        self.assertEqual(response.status_code, 201, response.content)
        saved = self.store.photos.get()
        with Image.open(saved.image.path) as image:
            self.assertEqual(dict(image.getexif()), {})
        self.assertNotIn("photo.jpg", saved.image.name)  # our own random name

    def test_an_image_over_4_mb_is_refused(self):
        # The panel's Vercel proxy drops bodies from about 4.4 MB, so the server limit stays below it (uploads.py).
        upload = SimpleUploadedFile("big.png", png() + b"\0" * (4 * 1024 * 1024), content_type="image/png")
        response = self.api.post(API + f"stores/{self.store.pk}/photos", {"file": upload})
        self.assertEqual((response.status_code, response.json()["file"]), (400, "Rasm 4 MB dan katta."))
        self.assertEqual(self.store.photos.count(), 0)

    def test_a_script_named_like_an_image_is_refused(self):
        upload = SimpleUploadedFile("x.png", b"<script>alert(1)</script>", content_type="image/png")
        self.assertEqual(self.api.post(API + f"stores/{self.store.pk}/photos", {"file": upload}).status_code, 400)
        self.assertEqual(self.store.photos.count(), 0)

    def test_svg_plan_is_cleaned_and_compared_with_zones(self):
        svg = (
            b'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 10 10" onload="alert(1)">'
            b'<script>alert(1)</script><rect id="B-2-03" class="zone" x="1" y="1" width="2" height="2" onclick="x()"/>'
            b'<rect id="B-2-09" class="zone" style="background:url(javascript:x)" fill="url(#a)" x="1" y="1" width="2" height="2"/>'
            b'<a xlink:href="javascript:alert(1)"><rect id="link" width="1" height="1"/></a>'
            b'<foreignObject><div xmlns="http://www.w3.org/1999/xhtml">x</div></foreignObject><text x="1" y="2">Kirish</text></svg>'
        )
        upload = SimpleUploadedFile("plan.svg", svg, content_type="image/svg+xml")
        response = self.api.post(API + f"floors/{self.floor.pk}/plan", {"file": upload})
        self.assertEqual(response.status_code, 200, response.content)
        body = response.json()
        self.assertEqual((body["shapes"], body["shapes_without_zone"], body["zones_without_shape"]), (["B-2-03", "B-2-09"], ["B-2-09"], []))
        self.floor.refresh_from_db()
        text = self.floor.plan.read().decode()
        for bad in ("script", "onload", "onclick", "javascript", "foreignObject", "xlink", "url(", "<a", "style"):
            self.assertNotIn(bad, text)
        self.assertIn('id="B-2-03"', text)
        self.assertIn(">Kirish<", text)

    def test_svg_with_an_entity_attack_is_refused(self):
        svg = b'<?xml version="1.0"?><!DOCTYPE svg [<!ENTITY x "xxxxxxxx">]><svg xmlns="http://www.w3.org/2000/svg">&x;</svg>'
        upload = SimpleUploadedFile("plan.svg", svg, content_type="image/svg+xml")
        self.assertEqual(self.api.post(API + f"floors/{self.floor.pk}/plan", {"file": upload}).status_code, 400)

    def test_zone_link_moves_the_store_and_frees_the_old_one(self):
        other_zone = Zone.objects.create(floor=self.floor, code="B-2-04")
        other = Store.objects.create(slug="other", name="Other")
        self.api.post(API + f"zones/{other_zone.pk}/store", {"store": self.store.pk}, content_type="application/json")
        self.store.refresh_from_db()
        self.assertEqual(self.store.zone, other_zone)
        response = self.api.post(API + f"zones/{other_zone.pk}/store", {"store": other.pk}, content_type="application/json")
        self.assertEqual(response.json()["store"]["name"], "Other")
        self.store.refresh_from_db()
        self.assertIsNone(self.store.zone)

    def test_promotion_status_filter_and_date_check(self):
        now = timezone.now()
        day = timezone.timedelta(days=1)
        Promotion.objects.create(title="Faol", starts_at=now - day, ends_at=now + day, is_published=True)
        Promotion.objects.create(title="Tugagan", starts_at=now - 3 * day, ends_at=now - day, is_published=True)
        Promotion.objects.create(title="Kelasi", starts_at=now + day, ends_at=now + 2 * day, is_published=True)
        Promotion.objects.create(title="Yashirin", starts_at=now - day, ends_at=now + day, is_published=False)
        for status_name, title in (("active", "Faol"), ("ended", "Tugagan"), ("upcoming", "Kelasi"), ("hidden", "Yashirin")):
            rows = self.api.get(API + f"promotions?status={status_name}").json()["results"]
            self.assertEqual([(r["title_uz"], r["status"]) for r in rows], [(title, status_name)])
        bad = {"title_uz": "X", "starts_at": now.isoformat(), "ends_at": (now - day).isoformat()}
        self.assertEqual(self.api.post(API + "promotions", bad, content_type="application/json").status_code, 400)

    def test_mall_content_edit_is_logged(self):
        response = self.api.patch(API + "mall", {"about_uz": "Biz haqimizda", "video_url": "https://example.com/v"}, content_type="application/json")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(AuditEntry.objects.get(object_type="mallinfo.mallinfo").changes["about_uz"], [None, "Biz haqimizda"])

    def test_banner_link_must_be_local_or_https(self):
        bad = self.api.post(API + "banners", {"title_uz": "Yangi", "link_url": "javascript:alert(1)"}, content_type="application/json")
        good = self.api.post(API + "banners", {"title_uz": "Yangi", "link_url": "/uz/promotions"}, content_type="application/json")
        self.assertEqual((bad.status_code, good.status_code), (400, 201))

    def test_invite_and_unlink_tenant(self):
        invite = self.api.post(API + "invites", {"store": self.store.pk}, content_type="application/json").json()
        self.assertEqual(invite["command"], f"/ijarachi {invite['code']}")
        self.assertTrue(TenantInvite.objects.get(code=invite["code"]).usable())
        bot_user = BotUser.objects.create(telegram_id=111, tenant_store=self.store)
        self.assertEqual(self.api.post(API + f"tenants/{bot_user.pk}/unlink").status_code, 200)
        bot_user.refresh_from_db()
        self.assertIsNone(bot_user.tenant_store)
        self.assertTrue(AuditEntry.objects.filter(object_type="bot.botuser", changes__tenant_store=[self.store.pk, None]).exists())


class ModerationTests(Base):
    def setUp(self):
        super().setUp()
        self.api = verified_client(self.manager)

    def test_old_values_are_saved_when_the_change_is_sent(self):
        sub = Submission.objects.create(store=self.store, kind=Submission.STORE_INFO, payload={"phone": "+998 71 000-00-55"})
        self.assertEqual(sub.before, {"phone": "+998 71 000-00-01"})
        detail = self.api.get(API + f"submissions/{sub.pk}").json()
        self.assertEqual(detail["changes"], [{"field": "phone", "old": "+998 71 000-00-01", "new": "+998 71 000-00-55"}])
        self.assertTrue(detail["before_saved"])

    def test_approve_applies_the_change_and_logs_old_and_new(self):
        product = Product.objects.create(store=self.store, name="Ko'ylak", in_stock=True, is_published=True)
        sub = Submission.objects.create(store=self.store, kind=Submission.PRODUCT_STOCK, product=product, payload={"in_stock": False})
        response = self.api.post(API + f"submissions/{sub.pk}/approve")
        self.assertEqual(response.json()["status"], "approved")
        product.refresh_from_db()
        self.assertFalse(product.in_stock)
        entry = AuditEntry.objects.get(action=AuditEntry.APPROVE)
        self.assertEqual(entry.changes["in_stock"], [True, False])
        self.assertEqual(entry.changes["status"], ["pending", "approved"])
        self.assertEqual(self.api.post(API + f"submissions/{sub.pk}/approve").status_code, 409)  # only once

    def test_reject_needs_a_reason(self):
        sub = Submission.objects.create(store=self.store, kind=Submission.STORE_INFO, payload={"phone": "+998 71 000-00-55"})
        self.assertEqual(self.api.post(API + f"submissions/{sub.pk}/reject", {}, content_type="application/json").status_code, 400)
        response = self.api.post(API + f"submissions/{sub.pk}/reject", {"reason": "Raqam noto'g'ri"}, content_type="application/json")
        self.assertEqual((response.json()["status"], response.json()["review_note"]), ("rejected", "Raqam noto'g'ri"))
        self.store.refresh_from_db()
        self.assertEqual(self.store.phone, "+998 71 000-00-01")

    def test_a_payload_that_no_longer_fits_changes_nothing(self):
        sub = Submission.objects.create(store=self.store, kind=Submission.STORE_INFO, payload={"telegram": "bad link!"})
        self.assertEqual(self.api.post(API + f"submissions/{sub.pk}/approve").status_code, 400)
        sub.refresh_from_db()
        self.assertEqual(sub.status, Submission.PENDING)
        self.assertFalse(AuditEntry.objects.filter(action=AuditEntry.APPROVE).exists())

    def test_rows_from_before_this_stage_show_todays_values(self):
        sub = Submission.objects.create(store=self.store, kind=Submission.STORE_INFO, payload={"phone": "+998 71 000-00-55"})
        Submission.objects.filter(pk=sub.pk).update(before=None)
        detail = self.api.get(API + f"submissions/{sub.pk}").json()
        self.assertEqual((detail["before_saved"], detail["changes"][0]["old"]), (False, "+998 71 000-00-01"))


class UserAdminTests(Base):
    def setUp(self):
        super().setUp()
        self.api = verified_client(self.superadmin)

    def test_superadmin_creates_a_content_manager(self):
        body = {"username": "new", "first_name": "Yangi", "role": "content_manager", "password": "Boshlangich-77!"}
        response = self.api.post(API + "users", body, content_type="application/json")
        self.assertEqual(response.status_code, 201, response.content)
        user = User.objects.get(username="new")
        self.assertTrue(user.is_staff and not user.is_superuser)
        self.assertEqual(list(user.groups.values_list("name", flat=True)), [CONTENT_MANAGER])
        self.assertNotIn("password", response.json())
        self.assertNotIn("password", AuditEntry.objects.get(action=AuditEntry.CREATE).changes)

    def test_weak_initial_password_is_refused(self):
        body = {"username": "new", "role": "analyst", "password": "12345"}
        response = self.api.post(API + "users", body, content_type="application/json")
        self.assertEqual(response.status_code, 400)
        self.assertIn("password_too_short:8", response.json()["password"])
        no_password = self.api.post(API + "users", {"username": "new2", "role": "analyst"}, content_type="application/json")
        self.assertEqual(no_password.json()["password"], ["password_required"])

    def test_tenants_are_not_listed(self):
        names = [u["username"] for u in self.api.get(API + "users").json()["results"]]
        self.assertEqual(sorted(names), ["analyst", "boss", "manager"])

    def test_cannot_lock_yourself_out(self):
        url = API + f"users/{self.superadmin.pk}"
        self.assertEqual(self.api.patch(url, {"is_active": False}, content_type="application/json").status_code, 400)
        self.assertEqual(self.api.patch(url, {"role": "analyst"}, content_type="application/json").status_code, 400)

    def test_deactivating_logs_the_user_out(self):
        manager = verified_client(self.manager)
        self.api.patch(API + f"users/{self.manager.pk}", {"is_active": False}, content_type="application/json")
        self.assertEqual(manager.get(API + "stores").status_code, 403)

    def test_role_change_logs_the_user_out_and_takes_rights_away(self):
        manager = verified_client(self.manager)
        response = self.api.patch(API + f"users/{self.manager.pk}", {"role": "analyst"}, content_type="application/json")
        self.assertEqual(response.json()["role"], "analyst")
        self.assertEqual(manager.get(API + "stores").status_code, 403)
        entry = AuditEntry.objects.get(action=AuditEntry.UPDATE, object_type="auth.user")
        self.assertIn("groups", entry.changes)

    def test_reset_2fa_removes_the_devices(self):
        verified_client(self.manager)
        self.api.post(API + f"users/{self.manager.pk}/reset-2fa")
        self.assertFalse(TOTPDevice.objects.filter(user=self.manager).exists())

    def test_audit_filters(self):
        self.api.patch(API + f"users/{self.manager.pk}", {"first_name": "Ali"}, content_type="application/json")
        rows = self.api.get(API + f"audit?object_type=auth.user&object_id={self.manager.pk}").json()["results"]
        self.assertEqual([r["changes"]["first_name"] for r in rows], [["", "Ali"]])
        self.assertEqual(self.api.get(API + "audit?from=2000-01-01&to=2000-01-02").json()["count"], 0)


class AnalyticsExportTests(Base):
    def test_csv_export(self):
        Event.objects.create(kind=Event.SEARCH, query="=HYPERLINK(1)", results=0)
        response = verified_client(self.analyst).get(API + "analytics.csv?period=day")
        self.assertEqual(response["Content-Type"], "text/csv; charset=utf-8")
        text = response.content.decode("utf-8-sig")
        self.assertTrue(text.startswith("Davr,Sahifa ko'rishlar,Qidiruvlar"))
        self.assertIn("Jami", text)

    def test_csv_cells_cannot_start_a_formula(self):
        from .views import csv_cell

        self.assertEqual(csv_cell("=1+1"), "'=1+1")
        self.assertEqual(csv_cell("-5"), "'-5")
        self.assertEqual(csv_cell(12), "12")


class DemoLabelTests(Base):
    """PRD A9: invented seed_demo data is labelled DEMO in the panel; real data entered in the panel is not."""

    def test_seed_demo_marks_its_records_and_me_says_so(self):
        client = verified_client(self.manager)
        self.assertFalse(client.get(API + "me").json()["demo_data"])  # only real (test) data so far
        from django.core.management import call_command

        call_command("seed_demo", verbosity=0)
        self.assertTrue(client.get(API + "me").json()["demo_data"])
        store = client.get(API + "stores?q=lola-beauty").json()["results"][0]
        self.assertTrue(store["is_demo"])
        self.assertTrue(client.get(API + "mall").json()["is_demo"])
        self.assertTrue(all(p["is_demo"] for p in client.get(API + "promotions").json()["results"]))

    def test_the_panel_cannot_set_the_label(self):
        client = verified_client(self.manager)
        response = client.post(API + "stores", {"slug": "real", "name": "Real", "categories": [self.category.pk], "is_demo": True}, content_type="application/json")
        self.assertEqual(response.status_code, 201, response.content)
        self.assertFalse(response.json()["is_demo"])
        self.assertFalse(Store.objects.get(slug="real").is_demo)
