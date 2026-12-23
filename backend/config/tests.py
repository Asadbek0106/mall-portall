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


class NoBasicAuthTests(TestCase):
    """HTTP Basic must not work anywhere: it would be a password check outside the login rate limit."""

    def setUp(self):
        cache.clear()
        from django.contrib.auth import get_user_model

        self.user = get_user_model().objects.create_user("tenant1", password="Right-pass-123", is_staff=True)

    def basic(self, password):
        import base64

        token = base64.b64encode(f"tenant1:{password}".encode()).decode()
        return {"HTTP_AUTHORIZATION": f"Basic {token}"}

    def test_a_basic_header_is_ignored_on_public_endpoints(self):
        wrong = self.client.get("/api/stores", **self.basic("wrong"))
        right = self.client.get("/api/stores", **self.basic("Right-pass-123"))
        # Same answer for a wrong and a right password: nothing to learn from it.
        self.assertEqual((wrong.status_code, right.status_code), (200, 200))

    def test_a_right_basic_password_opens_nothing_private(self):
        from django.conf import settings

        paths = ["/api/admin/dashboard", "/api/admin/stores"]
        if not settings.API_DOCS_PUBLIC:  # in DEBUG the schema is public on purpose (API_DOCS_PUBLIC)
            paths.append("/api/schema/")
        for path in paths:
            response = self.client.get(path, **self.basic("Right-pass-123"))
            self.assertIn(response.status_code, (401, 403), path)


class ApiThrottleTests(TestCase):
    def setUp(self):
        cache.clear()

    def test_public_api_answers_429_after_the_limit(self):
        with mock.patch.object(AnonRateThrottle, "THROTTLE_RATES", {"anon": "3/min"}):
            codes = [self.client.get("/api/stores").status_code for _ in range(4)]
        self.assertEqual(codes, [200, 200, 200, 429])

    @override_settings(CLIENT_IP_HEADER="X-Real-IP")
    def test_behind_railway_a_visitor_is_counted_by_x_real_ip(self):
        """The edge's own address and X-Forwarded-For change from request to request there."""

        def get(i, real_ip):
            return self.client.get("/api/stores", REMOTE_ADDR=f"100.64.0.{i}", HTTP_X_REAL_IP=real_ip,
                                   HTTP_X_FORWARDED_FOR=f"198.51.100.{i}").status_code

        with mock.patch.object(AnonRateThrottle, "THROTTLE_RATES", {"anon": "3/min"}):
            self.assertEqual([get(i, "203.0.113.7") for i in range(4)], [200, 200, 200, 429])
            self.assertEqual(get(9, "203.0.113.8"), 200)

    @override_settings(CLIENT_IP_HEADER="")
    def test_x_real_ip_is_not_trusted_without_the_setting(self):
        with mock.patch.object(AnonRateThrottle, "THROTTLE_RATES", {"anon": "3/min"}):
            codes = [self.client.get("/api/stores", HTTP_X_REAL_IP=f"203.0.113.{i}").status_code for i in range(4)]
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

    def test_the_count_is_shared_with_other_worker_processes(self):
        from django.db import connection

        for _ in range(3):
            self.post_login()
        # Every attempt is a row in the database, which every gunicorn worker reads (a per-process cache would not be).
        with connection.cursor() as cursor:
            cursor.execute("SELECT COUNT(*) FROM cache_table WHERE cache_key LIKE %s", ["%admin-login:203.0.113.7:%"])
            self.assertEqual(cursor.fetchone()[0], 3)

    @override_settings(CLIENT_IP_HEADER="X-Real-IP")
    def test_behind_railway_attempts_are_counted_by_x_real_ip(self):
        def post(i, path="/admin/login/"):
            return self.client.post(path, {"username": "x", "password": "y"}, REMOTE_ADDR=f"100.64.0.{i}",
                                    HTTP_X_FORWARDED_FOR=f"198.51.100.{i}", HTTP_X_REAL_IP="203.0.113.7").status_code

        self.assertEqual([post(i) for i in range(4)], [200, 200, 200, 429])
        self.assertEqual([post(i, "/api/admin/auth/otp/verify") for i in range(4)], [403, 403, 403, 429])

    @override_settings(CLIENT_IP_HEADER="X-Real-IP", PANEL_PROXY_SECRET="right")
    def test_people_behind_the_panel_do_not_share_a_limit(self):
        """All panel requests arrive from Vercel's address; the panel's server says whose they are."""

        def post(visitor, secret="right"):
            return self.client.post("/api/admin/auth/otp/verify", {}, HTTP_X_REAL_IP="192.0.2.1",
                                    HTTP_X_PANEL_CLIENT_IP=visitor, HTTP_X_PANEL_PROXY_SECRET=secret).status_code

        self.assertEqual([post("203.0.113.7") for _ in range(4)], [403, 403, 403, 429])
        self.assertEqual(post("203.0.113.8"), 403)  # a colleague is not locked out
        # Without the right secret the header is ignored: a new fake address each time does not help.
        self.assertEqual([post(f"198.51.100.{i}", "wrong") for i in range(4)], [403, 403, 403, 429])
        self.assertEqual(post("198.51.100.9", "n\xf6t ascii"), 429)
        with override_settings(PANEL_PROXY_SECRET=""):
            self.assertEqual(post("198.51.100.9", ""), 429)

    def test_the_block_lasts_the_whole_window(self):
        """cache.incr() used to shorten it to the cache's default of 5 minutes."""
        from datetime import timedelta

        from django.db import connection
        from django.utils import timezone

        for _ in range(3):
            self.post_login()
        with connection.cursor() as cursor:
            cursor.execute("SELECT MIN(expires) FROM cache_table WHERE cache_key LIKE %s", ["%admin-login:%"])
            left = cursor.fetchone()[0] - timezone.now()
        self.assertGreater(left, timedelta(minutes=14))

    def test_client_ip_reads_the_edge_header_only_when_it_holds_an_address(self):
        from django.test import RequestFactory

        from .ratelimit import client_ip

        def ip(value):
            return client_ip(RequestFactory().get("/", REMOTE_ADDR="100.64.0.1", HTTP_X_REAL_IP=value))

        with override_settings(CLIENT_IP_HEADER="X-Real-IP"):
            self.assertEqual(ip("203.0.113.7"), "203.0.113.7")
            self.assertEqual(ip("not an address"), "100.64.0.1")
            self.assertEqual(ip("::ffff:203.0.113.7"), "203.0.113.7")
            self.assertEqual(ip("2001:db8:1:2::5"), ip("2001:db8:1:2:ffff::9"))
            self.assertNotEqual(ip("2001:db8:1:2::5"), ip("2001:db8:1:3::5"))
        with override_settings(CLIENT_IP_HEADER=""):
            self.assertEqual(ip("203.0.113.7"), "100.64.0.1")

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


class ProductionMediaTests(TestCase):
    """Uploaded files on the Railway volume (OPEN_QUESTIONS #46): served by Django when SERVE_MEDIA is on, never
    outside MEDIA_ROOT, and not at all when it is off. urls.py reads the settings at import, so each test reloads it."""

    def load_urls(self, **settings_):
        import importlib
        import tempfile

        from django.urls import clear_url_caches

        import config.urls

        self.root = tempfile.mkdtemp()
        with open(f"{self.root}/plan.svg", "w") as f:
            f.write("<svg/>")
        override = override_settings(DEBUG=False, MEDIA_ROOT=self.root, SECURE_SSL_REDIRECT=False, **settings_)
        override.enable()
        self.addCleanup(lambda: (override.disable(), clear_url_caches(), importlib.reload(config.urls)))
        clear_url_caches()
        importlib.reload(config.urls)

    def test_files_are_served_from_media_root_when_serve_media_is_on(self):
        self.load_urls(SERVE_MEDIA=True)
        response = self.client.get("/media/plan.svg")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(b"".join(response.streaming_content), b"<svg/>")

    def test_paths_outside_media_root_are_refused(self):
        self.load_urls(SERVE_MEDIA=True)
        for path in ("/media/../manage.py", "/media/%2e%2e/config/settings.py", "/media/%2e%2e%2fmanage.py"):
            self.assertIn(self.client.get(path).status_code, (400, 404), path)  # refused, never the file

    def test_nothing_is_served_when_serve_media_is_off(self):
        self.load_urls(SERVE_MEDIA=False)
        self.assertEqual(self.client.get("/media/plan.svg").status_code, 404)
