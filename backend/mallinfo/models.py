from django.db import models
from django.utils import timezone

from catalog.validators import phone_number, telegram_username


class MallInfo(models.Model):
    """Exactly one row: the mall's own contacts. save() always writes pk=1."""

    name = models.CharField("Nomi", max_length=100)
    address = models.CharField("Manzil", max_length=200)  # translated
    working_hours = models.CharField("Ish vaqti", max_length=100)  # translated
    phone = models.CharField("Telefon", max_length=25, blank=True, validators=[phone_number])
    telegram = models.CharField("Telegram username", max_length=32, blank=True, validators=[telegram_username])
    about = models.TextField("Biz haqimizda", blank=True)  # translated
    # A link, not a file (docs/OPEN_QUESTIONS.md #48: video files are large).
    video_url = models.URLField("Video havolasi", blank=True)
    # Privacy policy (gap review #8): only the place for it. The text comes from the mall or its lawyer
    # (docs/OPEN_QUESTIONS.md #51); while it is empty the site shows no privacy page and no link to it.
    privacy = models.TextField("Maxfiylik siyosati", blank=True)  # translated
    # Set only by `manage.py seed_demo` (PRD A9: invented data is labelled DEMO in the staff panel). Not editable:
    # an edited demo record is still invented. Real data entered in the panel stays False.
    is_demo = models.BooleanField("Demo (oʻylab topilgan)", default=False, editable=False)

    class Meta:
        verbose_name = "Markaz ma'lumoti"
        verbose_name_plural = "Markaz ma'lumoti"

    def __str__(self):
        return self.name

    def save(self, *args, **kwargs):
        self.pk = 1
        super().save(*args, **kwargs)

    @classmethod
    def load(cls):
        return cls.objects.filter(pk=1).first()


class HomeBannerQuerySet(models.QuerySet):
    def showing(self, now=None):
        """What the home page shows: published, with a picture, started (or no start) and not ended (or no end).

        Same rule as the staff panel's "active" status (admin/lib/types.ts bannerStatus)."""
        now = now or timezone.now()
        return (
            self.filter(is_published=True)
            .exclude(image="").exclude(image__isnull=True)
            .filter(models.Q(starts_at__isnull=True) | models.Q(starts_at__lte=now))
            .filter(models.Q(ends_at__isnull=True) | models.Q(ends_at__gt=now))
        )


class HomeBanner(models.Model):
    """A banner for the home page (task module 6, TZ 3 "bosh sahifa: banner"). Edited in the staff panel."""

    title = models.CharField("Sarlavha", max_length=150)  # translated
    image = models.ImageField("Rasm", upload_to="banners/", null=True, blank=True)
    link_url = models.CharField("Havola", max_length=300, blank=True)
    sort_order = models.PositiveSmallIntegerField("Tartib", default=0)
    starts_at = models.DateTimeField("Boshlanishi", null=True, blank=True)
    ends_at = models.DateTimeField("Tugashi", null=True, blank=True)
    is_published = models.BooleanField("Saytda ko'rinadi", default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    objects = HomeBannerQuerySet.as_manager()

    class Meta:
        ordering = ["sort_order", "id"]
        verbose_name = "Bosh sahifa banneri"
        verbose_name_plural = "Bosh sahifa bannerlari"

    def __str__(self):
        return self.title
