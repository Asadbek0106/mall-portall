"""Who may use Django's /admin/ (developer's decisions 2026-12-18 and 2026-12-22, TZ 7 "2FA for admins").

Only a superadmin, with a password AND a two-factor code (django-otp; set up in the staff panel, /login/setup).
Content managers and analysts work in the staff panel (admin/), tenants in the Telegram Mini App (bot/cabinet.py).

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
MINI_APP_ONLY = (
    "Ijarachi kabineti Telegram botdagi Mini App'ga koʻchdi. Kirish kodini maʼmuriyatdan oling. / "
    "Кабинет арендатора переехал в Mini App в Telegram-боте. Код для входа выдаёт администрация."
)


class StaffAdminAuthenticationForm(OTPAdminAuthenticationForm):
    def clean(self):
        self.cleaned_data = AdminAuthenticationForm.clean(self)  # password, active, is_staff
        user = self.get_user()
        if not user.is_superuser:
            if user.groups.filter(name=TENANT).exists():
                raise forms.ValidationError(MINI_APP_ONLY, code="mini_app_only")
            raise forms.ValidationError(PANEL_ONLY, code="panel_only")
        self.clean_otp(user)
        return self.cleaned_data


class StaffAdminSite(OTPAdminSite):
    login_form = StaffAdminAuthenticationForm

    def __init__(self, name="admin"):
        super().__init__(name)  # keep the "admin" namespace: reverse("admin:...") and templates stay the same

    def has_permission(self, request):
        user = request.user
        # is_verified(): an old password-only session does not open /admin/.
        return user.is_active and user.is_staff and user.is_superuser and user.is_verified()
