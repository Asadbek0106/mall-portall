"""Telegram bot data. Only what the bot needs is stored (TZ 7): the Telegram id, the chosen language,
the tenant's shop link and the step of an unfinished dialog. No names, usernames or phone numbers."""
import secrets

from django.conf import settings
from django.db import models
from django.utils import timezone

LANGS = [("uz", "Oʻzbekcha"), ("ru", "Русский")]


class BotUser(models.Model):
    telegram_id = models.BigIntegerField("Telegram ID", unique=True)
    language = models.CharField("Til", max_length=2, choices=LANGS, blank=True)
    tenant_store = models.ForeignKey(
        "catalog.Store",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="tenants",
        verbose_name="Ijarachi doʻkoni",
        help_text="Boʻshatilsa, bu odam doʻkon maʼlumotini oʻzgartira olmaydi (xodim ketganda).",
    )
    state = models.CharField("Dialog qadami", max_length=40, blank=True)
    draft = models.JSONField("Dialog maʼlumoti", default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    last_seen = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Bot foydalanuvchisi"
        verbose_name_plural = "Bot foydalanuvchilari"

    def __str__(self):
        return str(self.telegram_id)

    def reset(self):
        self.state = ""
        self.draft = {}


def new_code():
    # 8 characters without look-alikes (0/O, 1/I), easy to type on a phone.
    alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
    return "".join(secrets.choice(alphabet) for _ in range(8))


def default_expiry():
    return timezone.now() + timezone.timedelta(days=settings.TENANT_INVITE_DAYS)


class TenantInvite(models.Model):
    """A one-time code an admin gives to a shop's owner; sending it to the bot links that Telegram account."""

    store = models.ForeignKey("catalog.Store", on_delete=models.CASCADE, related_name="invites", verbose_name="Doʻkon")
    code = models.CharField("Kod", max_length=8, unique=True, default=new_code, editable=False)
    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField("Amal qiladi", default=default_expiry)
    used_by = models.ForeignKey(BotUser, on_delete=models.SET_NULL, null=True, blank=True, verbose_name="Kim ishlatdi")
    used_at = models.DateTimeField("Ishlatilgan", null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Ijarachi kodi"
        verbose_name_plural = "Ijarachi kodlari"

    def __str__(self):
        return f"{self.store.name}: {self.code}"

    def usable(self, now=None):
        return self.used_at is None and (now or timezone.now()) < self.expires_at


class Submission(models.Model):
    """Every change a tenant sends, from the bot or the Mini App cabinet, approved or not: the history TZ 5 asks for."""

    PRODUCT_NEW = "product_new"
    PRODUCT_PRICE = "product_price"
    PRODUCT_STOCK = "product_stock"
    PROMO_NEW = "promo_new"
    PROMO_EDIT = "promo_edit"
    STORE_INFO = "store_info"  # phone, Telegram, working hours (TZ 5: contacts are a separate field)
    KINDS = [
        (PRODUCT_NEW, "Yangi mahsulot"),
        (PRODUCT_PRICE, "Narx oʻzgarishi"),
        (PRODUCT_STOCK, "Mavjudlik oʻzgarishi"),
        (PROMO_NEW, "Yangi aksiya"),
        (PROMO_EDIT, "Aksiyani tahrirlash"),
        (STORE_INFO, "Doʻkon kontaktlari"),
    ]
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"
    APPLIED = "applied"  # took effect without approval (price, PRD U9)
    STATUSES = [
        (PENDING, "Tasdiq kutilmoqda"),
        (APPROVED, "Tasdiqlandi"),
        (REJECTED, "Rad etildi"),
        (APPLIED, "Tasdiqsiz kuchga kirdi"),
    ]

    store = models.ForeignKey("catalog.Store", on_delete=models.CASCADE, related_name="submissions", verbose_name="Doʻkon")
    sender = models.ForeignKey(BotUser, on_delete=models.SET_NULL, null=True, blank=True, verbose_name="Yuborgan (bot)")
    # Only old rows: sent from the /admin/ cabinet, which was replaced by the Mini App (2026-12-22).
    author = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="tenant_submissions",
        verbose_name="Yuborgan (kabinet)",
    )
    kind = models.CharField("Turi", max_length=20, choices=KINDS)
    payload = models.JSONField("Maʼlumot")
    product = models.ForeignKey("catalog.Product", on_delete=models.SET_NULL, null=True, blank=True, verbose_name="Mahsulot")
    promotion = models.ForeignKey(
        "promotions.Promotion", on_delete=models.SET_NULL, null=True, blank=True, verbose_name="Aksiya"
    )
    status = models.CharField("Holati", max_length=10, choices=STATUSES, default=PENDING)
    created_at = models.DateTimeField("Yuborilgan", auto_now_add=True)
    reviewed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, verbose_name="Koʻrib chiqqan"
    )
    reviewed_at = models.DateTimeField("Koʻrib chiqilgan", null=True, blank=True)
    review_note = models.CharField("Izoh", max_length=200, blank=True)
    # The values the change replaces, saved when it is sent (same keys as payload), so moderation shows old <-> new.
    # Empty for rows sent before this field existed: the panel then shows today's values (bot/review.py).
    before = models.JSONField("Oldingi qiymatlar", null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Ijarachi oʻzgarishi"
        verbose_name_plural = "Ijarachi oʻzgarishlari"

    def __str__(self):
        return f"{self.store.name}: {self.get_kind_display()} ({self.get_status_display()})"

    def save(self, *args, **kwargs):
        if self._state.adding and self.before is None:
            from .review import current_values  # review.py imports this module

            self.before = current_values(self)
        super().save(*args, **kwargs)


class NewsSeen(models.Model):
    """The newest change that took effect without approval (a price, PRD U9) this staff member has looked at.
    Newer ones are counted in the panel's notice. Requests that wait need no such mark: a decision removes them."""

    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="news_seen")
    submission_id = models.PositiveBigIntegerField(default=0)
