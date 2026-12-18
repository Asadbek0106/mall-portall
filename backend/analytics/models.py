"""Site and bot analytics (TZ 3: searches, card views, contact clicks; TZ 8 KPIs).

No personal data is kept: no IP address, no cookie, no user id. Site views are not mall visitors
(TZ 8: real foot traffic is counted by a separate system).
"""
from django.db import models


class Event(models.Model):
    SEARCH = "search"
    STORE_VIEW = "store_view"
    CONTACT_CLICK = "contact_click"
    PROMO_VIEW = "promo_view"
    # One page opened on the site or in the Mini App (TZ 3 "sayt tashriflari"). Not a person and not a mall visit:
    # no cookie or id is kept, so the same person opening five pages counts five (TZ 8).
    PAGE_VIEW = "page_view"
    KINDS = [
        (SEARCH, "Qidiruv"),
        (STORE_VIEW, "Doʻkon kartochkasi ochildi"),
        (CONTACT_CLICK, "Aloqa bosildi"),
        (PROMO_VIEW, "Aksiyalar koʻrildi"),
        (PAGE_VIEW, "Sahifa ochildi"),
    ]
    CHANNELS = [("site", "Sayt"), ("miniapp", "Mini App"), ("bot", "Telegram bot")]
    CONTACTS = [("phone", "Telefon"), ("telegram", "Telegram")]

    kind = models.CharField("Turi", max_length=20, choices=KINDS)
    channel = models.CharField("Kanal", max_length=10, choices=CHANNELS, default="site")
    lang = models.CharField("Til", max_length=2, blank=True)
    store = models.ForeignKey(
        "catalog.Store", on_delete=models.SET_NULL, null=True, blank=True, related_name="events", verbose_name="Doʻkon"
    )
    query = models.CharField("Qidiruv soʻzi", max_length=100, blank=True)
    results = models.PositiveIntegerField("Natijalar soni", null=True, blank=True)
    contact = models.CharField("Aloqa turi", max_length=10, choices=CONTACTS, blank=True)
    created_at = models.DateTimeField("Vaqt", auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["kind", "created_at"])]
        verbose_name = "Hodisa"
        verbose_name_plural = "Hodisalar"

    def __str__(self):
        return f"{self.get_kind_display()} {self.created_at:%d.%m.%Y %H:%M}"


class Report(Event):
    """No table of its own: gives the admin a 'Hisobotlar' page and the view_report permission (Analitik role)."""

    class Meta:
        proxy = True
        verbose_name = "Hisobot"
        verbose_name_plural = "Hisobotlar"
