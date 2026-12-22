"""Users in Django's /admin/ (superadmins only).

The tenant cabinet that lived here moved to the Telegram Mini App on 2026-12-22 (bot/cabinet.py).
"""
from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from django.contrib.auth.models import User

from .models import TenantAccount


class TenantAccountInline(admin.StackedInline):
    """Old tenant logins, read-only: they open nothing any more. Shown so the superadmin knows which store still needs
    a bot code (staff panel, "Ijarachilar"); no new ones can be made here."""

    model = TenantAccount
    fields = ("store", "created_at")
    readonly_fields = fields
    can_delete = False
    extra = 0
    max_num = 0
    verbose_name = "Eski ijarachi logini (endi ishlamaydi: ijarachi Telegram Mini App orqali kiradi)"

    def has_add_permission(self, request, obj=None):
        return False


admin.site.unregister(User)


@admin.register(User)
class AccountUserAdmin(UserAdmin):
    """Users and roles: only the Superadmin has these permissions (accounts/roles.py)."""

    inlines = [TenantAccountInline]
    list_display = ("username", "first_name", "last_name", "is_active", "is_staff", "is_superuser", "roles", "store")

    @admin.display(description="Rollar")
    def roles(self, obj):
        return ", ".join(g.name for g in obj.groups.all()) or ("Superadmin" if obj.is_superuser else "—")

    @admin.display(description="Eski ijarachi logini")
    def store(self, obj):
        account = getattr(obj, "tenant", None)
        return account.store if account else "—"
