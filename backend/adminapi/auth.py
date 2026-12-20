"""Login for the staff panel: password, then a TOTP code (or a one-time recovery code). Session cookie + CSRF.

Flow (docs/ARCHITECTURE.md §3.2): GET auth/csrf -> POST auth/login -> {"otp": "setup" | "required"}
-> first time: GET auth/otp/setup (QR) + POST auth/otp/confirm (shows 10 recovery codes once)
-> otherwise: POST auth/otp/verify. Only then do the other /api/admin/ endpoints answer (PanelUser).
"""
import io

import qrcode
import qrcode.image.svg
from django.contrib.auth import authenticate, get_user_model, login, logout, update_session_auth_hash
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import transaction
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_protect, ensure_csrf_cookie
from django_otp import login as otp_login
from django_otp.plugins.otp_static.models import StaticDevice, StaticToken
from django_otp.plugins.otp_totp.models import TOTPDevice
from drf_spectacular.utils import OpenApiTypes, extend_schema, inline_serializer
from rest_framework import serializers, status
from rest_framework.authentication import SessionAuthentication
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from audit.models import AuditEntry
from catalog.models import Store
from mallinfo.models import MallInfo
from promotions.models import Promotion
from audit.services import record

from .passwords import password_problems
from .permissions import PanelUser, PanelUserBeforeOtp, is_panel_user, role_of

User = get_user_model()

RECOVERY_CODES = 10
TOTP_NAME = "Authenticator"
RECOVERY_NAME = "Recovery codes"


def has_totp(user):
    return TOTPDevice.objects.filter(user=user, confirmed=True).exists()


def new_recovery_codes(user):
    """Replace all recovery codes with 10 new ones; each works once (StaticDevice deletes a used token)."""
    device, _ = StaticDevice.objects.get_or_create(user=user, name=RECOVERY_NAME, defaults={"confirmed": True})
    device.token_set.all().delete()
    codes = [StaticToken.random_token() for _ in range(RECOVERY_CODES)]
    StaticToken.objects.bulk_create(StaticToken(device=device, token=c) for c in codes)
    return codes


def clean_code(text):
    return "".join(str(text or "").split()).lower()


class PanelView(APIView):
    """Session cookie only (no Basic auth: it would skip the second factor). CSRF is checked by DRF for it."""

    authentication_classes = [SessionAuthentication]
    permission_classes = [PanelUser]


Empty = inline_serializer("Empty", {})
Detail = inline_serializer("Detail", {"detail": serializers.CharField()})


class CsrfView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    @extend_schema(responses=Detail, summary="Set the csrftoken cookie (call before login)")
    @method_decorator(ensure_csrf_cookie)
    def get(self, request):
        return Response({"detail": "ok"})


# Why a login failed. The panel shows its own uz/ru text for each code (admin/lib/authErrors.ts);
# `detail` is a fallback for other API clients.
LOGIN_FAILURES = {
    "unknown_user": "Bunday login topilmadi.",
    "wrong_password": "Parol noto'g'ri.",
    "inactive": "Akkaunt bloklangan.",
    "no_panel_access": "Bu akkauntga boshqaruv paneliga kirish ruxsati yo'q.",
}


def login_failure(username, password, user):
    """The reason authenticate() gave nobody back (or gave a user who may not use the panel)."""
    if user is not None:
        return "no_panel_access"  # right password, but a tenant or a non-staff account
    account = User.objects.filter(**{User.USERNAME_FIELD: username}).first()
    if account is None:
        return "unknown_user"
    if not account.check_password(password):
        return "wrong_password"
    if not account.is_active:
        return "inactive"  # ModelBackend refuses inactive users even with the right password
    return "no_panel_access"


class LoginIn(serializers.Serializer):
    username = serializers.CharField(max_length=150)
    password = serializers.CharField(max_length=128, trim_whitespace=False)


@method_decorator(csrf_protect, name="dispatch")  # login CSRF: DRF skips the check for anonymous requests
class LoginView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    @extend_schema(request=LoginIn, responses=inline_serializer("LoginOut", {"otp": serializers.ChoiceField(["setup", "required"])}))
    def post(self, request):
        data = LoginIn(data=request.data)
        data.is_valid(raise_exception=True)
        user = authenticate(request, **data.validated_data)
        if user is None or not is_panel_user(user):
            # The developer asked (2026-12-19) for the reason of a failed login, not one shared answer; see
            # docs/decisions.md. Password guessing stays limited to 10 tries per IP in 15 min (config/ratelimit.py).
            code = login_failure(data.validated_data["username"], data.validated_data["password"], user)
            return Response({"code": code, "detail": LOGIN_FAILURES[code]}, status=status.HTTP_400_BAD_REQUEST)
        login(request, user)  # a new session id; not verified until the code step
        return Response({"otp": "required" if has_totp(user) else "setup"})


class LogoutView(PanelView):
    permission_classes = [PanelUserBeforeOtp]

    @extend_schema(request=None, responses=Detail)
    def post(self, request):
        record(request.user, AuditEntry.LOGOUT, request.user)
        logout(request)
        return Response({"detail": "ok"})


class OtpSetupView(PanelView):
    """First connection of an authenticator app. Refused once a confirmed one exists: only the superadmin can
    reset it (users/{id}/reset-2fa), so a stolen password alone cannot add a second app."""

    permission_classes = [PanelUserBeforeOtp]

    @extend_schema(responses=inline_serializer("OtpSetup", {"otpauth_url": serializers.CharField(), "qr_svg": serializers.CharField()}))
    def get(self, request):
        user = request.user
        if has_totp(user):
            return Response({"detail": "2FA allaqachon ulangan."}, status=status.HTTP_409_CONFLICT)
        device = TOTPDevice.objects.filter(user=user, confirmed=False).first() or TOTPDevice.objects.create(
            user=user, name=TOTP_NAME, confirmed=False
        )
        url = device.config_url
        out = io.BytesIO()
        qrcode.make(url, image_factory=qrcode.image.svg.SvgPathImage, box_size=8, border=2).save(out)
        return Response({"otpauth_url": url, "qr_svg": out.getvalue().decode("utf-8")})


class CodeIn(serializers.Serializer):
    code = serializers.CharField(max_length=32)


class OtpConfirmView(PanelView):
    permission_classes = [PanelUserBeforeOtp]

    @extend_schema(request=CodeIn, responses=inline_serializer("RecoveryCodes", {"recovery_codes": serializers.ListField(child=serializers.CharField())}))
    @transaction.atomic
    def post(self, request):
        user = request.user
        data = CodeIn(data=request.data)
        data.is_valid(raise_exception=True)
        device = TOTPDevice.objects.filter(user=user, confirmed=False).first()
        if has_totp(user) or device is None:
            return Response({"detail": "Avval QR kodni oling."}, status=status.HTTP_409_CONFLICT)
        if not device.verify_token(clean_code(data.validated_data["code"])):
            return Response({"code": "wrong_code", "detail": "Kod noto'g'ri."}, status=status.HTTP_400_BAD_REQUEST)
        device.confirmed = True
        device.save(update_fields=["confirmed"])
        codes = new_recovery_codes(user)
        otp_login(request, device)
        record(user, AuditEntry.OTP, user, changes={"totp": [None, "connected"]})
        record(user, AuditEntry.LOGIN, user)
        return Response({"recovery_codes": codes})


class OtpVerifyView(PanelView):
    permission_classes = [PanelUserBeforeOtp]

    @extend_schema(request=CodeIn, responses=Detail)
    def post(self, request):
        user = request.user
        data = CodeIn(data=request.data)
        data.is_valid(raise_exception=True)
        code = clean_code(data.validated_data["code"])
        devices = list(TOTPDevice.objects.filter(user=user, confirmed=True)) + list(
            StaticDevice.objects.filter(user=user, confirmed=True)
        )
        if not any(isinstance(d, TOTPDevice) for d in devices):
            return Response({"detail": "2FA hali ulanmagan."}, status=status.HTTP_409_CONFLICT)
        for device in devices:
            # verify_token applies django-otp's own growing delay after wrong codes (per device).
            if device.verify_token(code):
                otp_login(request, device)
                changes = {"recovery_code": [None, "used"]} if isinstance(device, StaticDevice) else {}
                record(user, AuditEntry.LOGIN, user, changes=changes)
                return Response({"detail": "ok"})
        return Response({"code": "wrong_code", "detail": "Kod noto'g'ri."}, status=status.HTTP_400_BAD_REQUEST)


class RecoveryCodesIn(serializers.Serializer):
    password = serializers.CharField(max_length=128, trim_whitespace=False)


class RecoveryCodesView(PanelView):
    """New codes replace a second factor, so they need the password again: an unattended open session is not enough
    (independent review 2026-12-19)."""

    @extend_schema(request=RecoveryCodesIn, responses=inline_serializer("NewRecoveryCodes", {"recovery_codes": serializers.ListField(child=serializers.CharField())}))
    @transaction.atomic
    def post(self, request):
        data = RecoveryCodesIn(data=request.data)
        data.is_valid(raise_exception=True)
        if not request.user.check_password(data.validated_data["password"]):
            return Response({"password": ["wrong_old_password"]}, status=status.HTTP_400_BAD_REQUEST)
        codes = new_recovery_codes(request.user)
        record(request.user, AuditEntry.OTP, request.user, changes={"recovery_codes": [None, "renewed"]})
        return Response({"recovery_codes": codes})


class PasswordIn(serializers.Serializer):
    old_password = serializers.CharField(max_length=128, trim_whitespace=False)
    new_password = serializers.CharField(max_length=128, trim_whitespace=False)


class PasswordView(PanelView):
    @extend_schema(request=PasswordIn, responses=Detail)
    def post(self, request):
        user = request.user
        data = PasswordIn(data=request.data)
        data.is_valid(raise_exception=True)
        if not user.check_password(data.validated_data["old_password"]):
            return Response({"old_password": ["wrong_old_password"]}, status=status.HTTP_400_BAD_REQUEST)
        try:
            validate_password(data.validated_data["new_password"], user)
        except DjangoValidationError as error:
            return Response({"new_password": password_problems(error)}, status=status.HTTP_400_BAD_REQUEST)
        user.set_password(data.validated_data["new_password"])
        user.save(update_fields=["password"])
        update_session_auth_hash(request, user)  # this session stays; other sessions of the user end
        record(user, AuditEntry.PASSWORD, user, changes={"password": [None, "changed"]})
        return Response({"detail": "ok"})


def has_demo_data():
    return (
        Store.objects.filter(is_demo=True).exists()
        or Promotion.objects.filter(is_demo=True).exists()
        or MallInfo.objects.filter(is_demo=True).exists()
    )


class MeView(PanelView):
    """Who is logged in and what they may do. The frontend uses `permissions` only to hide menus and buttons."""

    permission_classes = [PanelUserBeforeOtp]

    @extend_schema(responses=OpenApiTypes.OBJECT)
    def get(self, request):
        user = request.user
        return Response(
            {
                "id": user.pk,
                "username": user.username,
                "first_name": user.first_name,
                "last_name": user.last_name,
                "role": role_of(user),
                "is_superuser": user.is_superuser,
                "verified": user.is_verified(),
                "otp_configured": has_totp(user),
                "permissions": sorted(user.get_all_permissions()) if user.is_verified() else [],
                # PRD A9: the panel shows a DEMO badge while invented seed_demo data is in the database.
                "demo_data": user.is_verified() and has_demo_data(),
            }
        )
