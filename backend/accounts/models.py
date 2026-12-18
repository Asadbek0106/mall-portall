from django.conf import settings
from django.db import models

from bot.models import Submission
from catalog.models import Product, Store
from promotions.models import Promotion


class TenantAccount(models.Model):
    """Links an admin user to the one store they rent (TZ 5: a tenant changes only their own store)."""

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


# The tenant cabinet. Proxy models use the same tables; they only give the tenant their own admin pages and
# permissions, separate from the content manager's full lists.


class MyStore(Store):
    class Meta:
        proxy = True
        verbose_name = "Mening doʻkonim"
        verbose_name_plural = "Mening doʻkonim"


class MyProduct(Product):
    class Meta:
        proxy = True
        verbose_name = "Mahsulot"
        verbose_name_plural = "Mahsulotlarim"


class MyPromotion(Promotion):
    class Meta:
        proxy = True
        verbose_name = "Aksiya"
        verbose_name_plural = "Aksiyalarim"


class MyRequest(Submission):
    class Meta:
        proxy = True
        verbose_name = "Soʻrov"
        verbose_name_plural = "Soʻrovlarim (tarix)"
