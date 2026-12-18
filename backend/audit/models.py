from django.conf import settings
from django.db import models


class AuditEntry(models.Model):
    """One change made in the staff panel: who, when, what, old -> new (task 2026-12-18).

    Written only by audit.services.record(), in the same transaction as the change. Never edited or deleted.
    No IP address is kept (docs/PRD.md §16 A5). Passwords and 2FA secrets are never put in `changes`.
    """

    CREATE = "create"
    UPDATE = "update"
    DELETE = "delete"
    APPROVE = "approve"
    REJECT = "reject"
    UPLOAD = "upload"
    LOGIN = "login"
    LOGOUT = "logout"
    OTP = "otp"
    PASSWORD = "password"
    ACTIONS = [
        (CREATE, "Yaratildi"),
        (UPDATE, "Oʻzgartirildi"),
        (DELETE, "Oʻchirildi"),
        (APPROVE, "Tasdiqlandi"),
        (REJECT, "Rad etildi"),
        (UPLOAD, "Fayl yuklandi"),
        (LOGIN, "Kirdi"),
        (LOGOUT, "Chiqdi"),
        (OTP, "2FA oʻzgardi"),
        (PASSWORD, "Parol oʻzgardi"),
    ]

    created_at = models.DateTimeField("Vaqt", auto_now_add=True, db_index=True)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name="+", verbose_name="Kim"
    )
    username = models.CharField("Login", max_length=150, blank=True)  # kept even if the user row goes away
    action = models.CharField("Amal", max_length=10, choices=ACTIONS)
    object_type = models.CharField("Obyekt turi", max_length=60, blank=True)  # "catalog.store"
    object_id = models.CharField("Obyekt id", max_length=40, blank=True)
    object_repr = models.CharField("Obyekt", max_length=200, blank=True)
    changes = models.JSONField("Oʻzgarishlar", default=dict, blank=True)  # {field: [old, new]}

    class Meta:
        ordering = ["-created_at", "-id"]
        indexes = [models.Index(fields=["object_type", "object_id"])]
        verbose_name = "Audit yozuvi"
        verbose_name_plural = "Audit jurnali"

    def __str__(self):
        return f"{self.username} {self.action} {self.object_type}#{self.object_id}"
