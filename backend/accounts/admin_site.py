"""Who may use Django's /admin/ (developer's decision 2026-12-18, TZ 7 "2FA for admins").

- Superadmin: password AND a two-factor code (django-otp). The code is set up in the staff panel (/login/setup).
- Tenant: password only, until the Telegram Mini App cabinet replaces the admin cabinet (decision #44/#45).
- Content manager and analyst: refused. They work in the staff panel (admin/), which asks for the code.

Without this, any staff account could open /admin/ with a password alone and skip the panel's two-factor check.
"""
from django import forms
from django.contrib.admin.forms import AdminAuthenticationForm
from django_otp.admin import OTPAdminAuthenticationForm, OTPAdminSite

from .roles import TENANT

PANEL_ONLY = (
    "Bu akkaunt alohida boshqaruv panelida ishlaydi: oʻsha yerdan kiring. / "
    "Эта учётная запись работает в отдельной панели управления: войдите там."
)


def is_tenant(user):
    return user.groups.filter(name=TENANT).exists()


class StaffAdminAuthenticationForm(OTPAdminAuthenticationForm):
    def clean(self):
        self.cleaned_data = AdminAuthenticationForm.clean(self)  # password, active, is_staff
        user = self.get_user()
        if user.is_superuser:
            self.clean_otp(user)
        elif not is_tenant(user):
            raise forms.ValidationError(PANEL_ONLY, code="panel_only")
        return self.cleaned_data


class StaffAdminSite(OTPAdminSite):
    login_form = StaffAdminAuthenticationForm

    def __init__(self, name="admin"):
        super().__init__(name)  # keep the "admin" namespace: reverse("admin:...") and templates stay the same

    def has_permission(self, request):
        user = request.user
        if not (user.is_active and user.is_staff):
            return False
        if user.is_superuser:
            return user.is_verified()  # an old password-only session no longer opens /admin/
        return is_tenant(user)
