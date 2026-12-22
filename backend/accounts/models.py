from django.conf import settings
from django.db import models


class TenantAccount(models.Model):
    """An old tenant login (1.3.0 – 1.9.1): it opened the cabinet inside /admin/.

    Since 1.10.0 tenants work in the Telegram Mini App and are linked by bot.BotUser.tenant_store, so a row here opens
    nothing. The table stays: the rows are real data, and the Ijarachi group they give keeps these accounts out of the
    staff panel (adminapi/permissions.py).
    """

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="tenant", verbose_name="Foydalanuvchi"
    )
    store = models.ForeignKey(
        "catalog.Store", on_delete=models.CASCADE, related_name="tenant_accounts", verbose_name="Doʻkon"
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "Ijarachi doʻkoni"
        verbose_name_plural = "Ijarachi doʻkoni"

    def __str__(self):
        return f"{self.user} → {self.store}"
