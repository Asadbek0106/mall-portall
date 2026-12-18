"""Gap review 2026-12-18 #3: what the staff panel uploads reaches the public API (and so the site)."""
import shutil
import tempfile
from datetime import timedelta

from django.core.files.base import ContentFile
from django.core.management import call_command
from django.test import TestCase, override_settings
from django.utils import timezone

from catalog.models import Floor, Store, StorePhoto
from promotions.models import Promotion

from .models import HomeBanner, MallInfo

MEDIA = tempfile.mkdtemp(prefix="test-media-")


@override_settings(MEDIA_ROOT=MEDIA)
class PublicUploadsTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("seed_demo", verbosity=0)

    @classmethod
    def tearDownClass(cls):
        super().tearDownClass()
        shutil.rmtree(MEDIA, ignore_errors=True)

    def banner(self, **extra):
        b = HomeBanner(title_uz="Demo", is_published=True, **extra)
        b.image.save("b.png", ContentFile(b"x"), save=False)
        b.save()
        return b

    def test_banners_show_only_published_current_ones_with_a_picture(self):
        now = timezone.now()
        shown = self.banner()
        self.banner(starts_at=now + timedelta(days=1))  # not started
        self.banner(ends_at=now - timedelta(minutes=1))  # ended
        HomeBanner.objects.create(title_uz="No picture", is_published=True)
        hidden = self.banner()
        hidden.is_published = False
        hidden.save()
        data = self.client.get("/api/banners").json()
        self.assertEqual([b["id"] for b in data], [shown.id])
        self.assertTrue(data[0]["image_url"].startswith("/media/banners/"))

    def test_store_uses_the_uploaded_photo_first_and_lists_all(self):
        store = Store.objects.published().first()
        old = store.photo_url
        self.assertEqual(self.client.get(f"/api/stores/{store.slug}").json()["photo_url"], old)
        for order in (1, 0):
            photo = StorePhoto(store=store, sort_order=order)
            photo.image.save(f"p{order}.jpg", ContentFile(b"x"), save=True)
        data = self.client.get(f"/api/stores/{store.slug}").json()
        self.assertEqual(len(data["photos"]), 2)
        self.assertEqual(data["photo_url"], data["photos"][0])
        self.assertIn("p0", data["photo_url"])
        listed = next(s for s in self.client.get("/api/stores").json() if s["slug"] == store.slug)
        self.assertEqual(listed["photo_url"], data["photo_url"])

    def test_floor_gives_the_uploaded_plan_or_nothing(self):
        floor = Floor.objects.first()
        row = lambda: next(f for f in self.client.get("/api/floors").json() if f["svg_file"] == floor.svg_file)  # noqa: E731
        self.assertEqual(row()["plan_url"], "")
        floor.plan.save("plan.svg", ContentFile(b"<svg/>"), save=True)
        self.assertTrue(row()["plan_url"].startswith("/media/plans/"))

    def test_promotion_uses_the_uploaded_banner(self):
        promo = Promotion.objects.active().first()
        promo.banner.save("promo.png", ContentFile(b"x"), save=True)
        data = next(p for p in self.client.get("/api/promotions").json() if p["id"] == promo.id)
        self.assertTrue(data["banner_url"].startswith("/media/promotions/"))

    def test_mall_info_has_about_text_and_video_link(self):
        info = MallInfo.load()
        info.about_uz, info.about_ru, info.video_url = "Matn", "Текст", "https://example.com/v"
        info.save()
        data = self.client.get("/api/mall").json()
        self.assertEqual(data["about"], {"uz": "Matn", "ru": "Текст"})
        self.assertEqual(data["video_url"], "https://example.com/v")

    def test_privacy_text_is_empty_until_the_mall_fills_it(self):
        # Gap review #8: only the place for the text; nobody writes it for the mall (OPEN_QUESTIONS #51).
        self.assertEqual(self.client.get("/api/mall").json()["privacy"], {"uz": "", "ru": ""})
        info = MallInfo.load()
        info.privacy_uz = "Siyosat matni"
        info.save()
        self.assertEqual(self.client.get("/api/mall").json()["privacy"], {"uz": "Siyosat matni", "ru": ""})
