from django.core.exceptions import ValidationError
from django.db import models
from django.utils import timezone


class PromotionQuerySet(models.QuerySet):
    def active(self, now=None):
        """Published, already started and not yet ended. The API never returns anything else."""
        now = now or timezone.now()
        return self.filter(is_published=True, starts_at__lte=now, ends_at__gt=now).filter(
            models.Q(store__isnull=True) | models.Q(store__is_published=True)
        )


class Promotion(models.Model):
    title = models.CharField("Sarlavha", max_length=150)  # translated
    conditions = models.TextField("Shartlar", blank=True)  # translated
    starts_at = models.DateTimeField("Boshlanishi")
    ends_at = models.DateTimeField("Tugashi")
    store = models.ForeignKey(
        "catalog.Store",
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="promotions",
        verbose_name="Do'kon",
        help_text="Bo'sh bo'lsa, aksiya butun markazniki.",
    )
    banner_url = models.CharField("Banner manzili", max_length=300, blank=True)
    banner = models.ImageField("Yuklangan banner", upload_to="promotions/", null=True, blank=True)
    is_published = models.BooleanField("Saytda ko'rinadi", default=False)
    # Set only by `manage.py seed_demo` (PRD A9: invented data is labelled DEMO in the staff panel). Not editable:
    # an edited demo record is still invented. Real data entered in the panel stays False.
    is_demo = models.BooleanField("Demo (oʻylab topilgan)", default=False, editable=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    objects = PromotionQuerySet.as_manager()

    class Meta:
        ordering = ["ends_at"]
        verbose_name = "Aksiya"
        verbose_name_plural = "Aksiyalar"

    def __str__(self):
        return self.title

    def clean(self):
        if self.starts_at and self.ends_at and self.ends_at <= self.starts_at:
            raise ValidationError({"ends_at": "Tugash vaqti boshlanish vaqtidan keyin bo'lishi kerak."})
