"""Analytics (TZ 3, 8): events are validated, keep no personal data, and the report counts them right."""
from django.contrib.auth.models import User
from django.core.cache import cache
from django.core.management import call_command
from django.test import TestCase
from django.utils import timezone

from accounts.testing import login_verified
from catalog.models import Store

from .models import Event
from .reports import build_report, start_of


class EventApiTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("seed_demo", verbosity=0)

    def setUp(self):
        cache.clear()  # throttle counters

    def post(self, **body):
        return self.client.post("/api/events", body, content_type="application/json")

    def test_valid_events_are_stored_without_personal_data(self):
        self.assertEqual(self.post(kind="search", query="  Kafe  Bar ", results=3, lang="uz").status_code, 204)
        self.assertEqual(self.post(kind="store_view", store="lola-beauty", channel="miniapp").status_code, 204)
        self.assertEqual(self.post(kind="contact_click", store="lola-beauty", contact="phone").status_code, 204)
        self.assertEqual(self.post(kind="promo_view").status_code, 204)
        self.assertEqual(self.post(kind="page_view", lang="ru").status_code, 204)
        self.assertEqual(Event.objects.get(kind="page_view").lang, "ru")
        search = Event.objects.get(kind="search")
        self.assertEqual((search.query, search.results, search.lang), ("kafe bar", 3, "uz"))
        self.assertEqual(Event.objects.get(kind="store_view").channel, "miniapp")
        field_names = {f.name for f in Event._meta.fields}
        self.assertFalse(field_names & {"ip", "user", "user_agent", "session"})

    def test_bad_events_are_refused(self):
        bad = [
            {"kind": "hack"},
            {"kind": "store_view"},  # no store
            {"kind": "store_view", "store": "no-such-store"},
            {"kind": "contact_click", "store": "lola-beauty"},  # no contact type
            {"kind": "search", "query": "x"},  # no result count
            {"kind": "search", "query": "x" * 101, "results": 1},
            {"kind": "promo_view", "channel": "bot"},  # only the server records bot events
        ]
        for body in bad:
            self.assertEqual(self.post(**body).status_code, 400, body)
        self.assertFalse(Event.objects.exists())

    def test_a_hidden_store_is_not_counted(self):
        Store.objects.filter(slug="lola-beauty").update(is_published=False)
        self.assertEqual(self.post(kind="store_view", store="lola-beauty").status_code, 400)

    def test_flood_is_limited(self):
        codes = [self.post(kind="promo_view").status_code for _ in range(605)]
        self.assertIn(429, codes)


class ReportTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("seed_demo", verbosity=0)
        cls.store = Store.objects.get(slug="lola-beauty")

    def add(self, kind, days_ago=0, **fields):
        event = Event.objects.create(kind=kind, **fields)
        Event.objects.filter(pk=event.pk).update(created_at=timezone.now() - timezone.timedelta(days=days_ago))

    def test_kpis_per_period(self):
        for query, results in (("kafe", 12), ("kafe", 12), ("zzz", 0), ("atir", 2)):
            self.add("search", query=query, results=results)
        self.add("store_view", store=self.store)
        self.add("store_view", store=self.store)
        self.add("contact_click", store=self.store, contact="telegram")
        self.add("promo_view", channel="bot")
        self.add("search", days_ago=400, query="eski", results=1)  # outside every period
        report = build_report("month")
        total = report["total"]
        self.assertEqual((total["searches"], total["found_pct"], total["views"], total["contacts"]), (4, 75, 2, 1))
        self.assertEqual((total["view_per_search"], total["contact_per_view"], total["promos"]), (50, 50, 1))
        self.assertEqual(report["top_queries"][0], {"query": "kafe", "n": 2})
        self.assertEqual(report["not_found"], [{"query": "zzz", "n": 1}])
        self.assertEqual(report["top_stores"][0]["store__slug"], "lola-beauty")
        self.assertEqual(build_report("month", channel="bot")["total"]["promos"], 1)
        self.assertEqual(build_report("month", channel="bot")["total"]["searches"], 0)

    def test_page_views_are_counted_apart_from_the_other_events(self):
        # TZ 3 "sayt tashriflari": pages opened on the site or in the Mini App.
        for _ in range(3):
            self.add("page_view")
        self.add("page_view", channel="miniapp")
        self.add("store_view", store=self.store)
        report = build_report("day")
        self.assertEqual((report["total"]["pages"], report["total"]["views"]), (4, 1))
        self.assertEqual(build_report("day", channel="miniapp")["total"]["pages"], 1)
        self.assertEqual(report["rows"][0]["pages"], 4)

    def test_empty_report_has_no_division_by_zero(self):
        total = build_report("day")["total"]
        self.assertEqual((total["searches"], total["found_pct"], total["contact_per_view"]), (0, None, None))

    def test_period_starts(self):
        now = timezone.make_aware(timezone.datetime(2026, 12, 18, 15, 0))
        self.assertEqual(start_of("day", now).date().isoformat(), "2026-12-05")
        self.assertEqual(start_of("week", now).date().isoformat(), "2026-09-28")  # a Monday, 12 weeks
        self.assertEqual(start_of("month", now).date().isoformat(), "2026-01-01")

    def test_report_page_renders_for_a_superadmin(self):
        self.add("search", query="kafe", results=12)
        login_verified(self.client, User.objects.create_superuser("boss", password="test-only-Pass-123"))
        for period in ("day", "week", "month", "nonsense"):
            page = self.client.get(f"/admin/analytics/report/?period={period}&channel=site")
            self.assertEqual(page.status_code, 200)
            self.assertIn("Muvaffaqiyatli qidiruv", page.content.decode())
