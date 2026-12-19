"""Tests for cross-app behaviour: frontend revalidation and rate limits (AGENTS.md: rate limiting on public endpoints)."""
import urllib.error
from unittest import mock

from django.core.cache import cache
from django.db import transaction
from django.test import TestCase, override_settings
from rest_framework.throttling import AnonRateThrottle

from catalog.models import Category, Store

URL = "http://frontend:3000/api/revalidate"


@override_settings(FRONTEND_REVALIDATE_URL=URL, REVALIDATE_SECRET="test-secret")
class RevalidateTests(TestCase):
    """An admin change must reach the site at once, and a down frontend must not break the admin."""

    def test_saving_a_store_calls_the_frontend_with_the_secret(self):
        with mock.patch("config.revalidate.urllib.request.urlopen") as urlopen:
            with self.captureOnCommitCallbacks(execute=True):
                Store.objects.create(slug="nur", name="Nur")
        urlopen.assert_called_once()
        request = urlopen.call_args.args[0]
        self.assertEqual(request.full_url, URL)
        self.assertEqual(request.get_method(), "POST")
        self.assertEqual(request.get_header("X-revalidate-secret"), "test-secret")

    def test_many_changes_in_one_transaction_make_one_call(self):
        with mock.patch("config.revalidate.urllib.request.urlopen") as urlopen:
            with self.captureOnCommitCallbacks(execute=True):
                with transaction.atomic():
                    Category.objects.create(slug="a", name="A")
                    Category.objects.create(slug="b", name="B")
                    Store.objects.create(slug="nur", name="Nur").delete()
        self.assertEqual(urlopen.call_count, 1)

    def test_a_rolled_back_save_does_not_block_later_calls(self):
        with mock.patch("config.revalidate.urllib.request.urlopen") as urlopen:
            with self.captureOnCommitCallbacks(execute=True):
                try:
                    with transaction.atomic():
                        Store.objects.create(slug="nur", name="Nur")
                        raise RuntimeError("admin form failed")
                except RuntimeError:
                    pass
                Store.objects.create(slug="lola", name="Lola")
        self.assertEqual(urlopen.call_count, 1)

    def test_frontend_down_does_not_break_saving(self):
        with mock.patch("config.revalidate.urllib.request.urlopen", side_effect=urllib.error.URLError("refused")):
            with self.captureOnCommitCallbacks(execute=True):
                Store.objects.create(slug="nur", name="Nur")
        self.assertTrue(Store.objects.filter(slug="nur").exists())

    @override_settings(FRONTEND_REVALIDATE_URL="")
    def test_nothing_is_sent_when_not_configured(self):
        with mock.patch("config.revalidate.urllib.request.urlopen") as urlopen:
            with self.captureOnCommitCallbacks(execute=True):
                Store.objects.create(slug="nur", name="Nur")
        urlopen.assert_not_called()


class ApiThrottleTests(TestCase):
    def setUp(self):
        cache.clear()

    def test_public_api_answers_429_after_the_limit(self):
        with mock.patch.object(AnonRateThrottle, "THROTTLE_RATES", {"anon": "3/min"}):
            codes = [self.client.get("/api/stores").status_code for _ in range(4)]
        self.assertEqual(codes, [200, 200, 200, 429])


@override_settings(ADMIN_LOGIN_MAX_ATTEMPTS=3)
class AdminLoginRateLimitTests(TestCase):
    def setUp(self):
        cache.clear()

    def post_login(self, ip="203.0.113.7"):
        return self.client.post("/admin/login/", {"username": "x", "password": "wrong"}, REMOTE_ADDR=ip)

    def test_blocks_password_guessing_after_the_limit(self):
        codes = [self.post_login().status_code for _ in range(4)]
        self.assertEqual(codes, [200, 200, 200, 429])  # 200 = login form shown again with an error
        self.assertEqual(self.post_login()["Retry-After"], "900")

    def test_other_addresses_and_the_login_page_itself_still_work(self):
        for _ in range(4):
            self.post_login()
        self.assertEqual(self.post_login(ip="198.51.100.9").status_code, 200)
        self.assertEqual(self.client.get("/admin/login/", REMOTE_ADDR="203.0.113.7").status_code, 200)

    @override_settings(REST_FRAMEWORK={"NUM_PROXIES": 0})
    def test_a_faked_forwarded_header_does_not_reset_the_count(self):
        for i in range(3):
            self.client.post("/admin/login/", {"username": "x", "password": "y"}, REMOTE_ADDR="203.0.113.7",
                             HTTP_X_FORWARDED_FOR=f"10.0.0.{i}")
        response = self.client.post("/admin/login/", {"username": "x", "password": "y"}, REMOTE_ADDR="203.0.113.7",
                                    HTTP_X_FORWARDED_FOR="10.0.0.99")
        self.assertEqual(response.status_code, 429)


class ApiDatabaseErrorTests(TestCase):
    """A database that cannot be reached gives JSON with a code on /api/, not an HTML 500 page."""

    def test_api_answers_503_with_a_code(self):
        from unittest import mock

        from django.db import OperationalError

        with mock.patch("adminapi.auth.authenticate", side_effect=OperationalError("connection refused")):
            self.client.get("/api/admin/auth/csrf")
            response = self.client.post(
                "/api/admin/auth/login", {"username": "a", "password": "b"}, content_type="application/json"
            )
        self.assertEqual(response.status_code, 503)
        self.assertEqual(response.json()["code"], "database_unavailable")

    def test_other_pages_keep_djangos_own_handling(self):
        from django.http import HttpRequest

        from django.db import OperationalError

        from .errors import ApiDatabaseErrorMiddleware

        request = HttpRequest()
        request.path = "/admin/"
        self.assertIsNone(ApiDatabaseErrorMiddleware(lambda r: None).process_exception(request, OperationalError()))
