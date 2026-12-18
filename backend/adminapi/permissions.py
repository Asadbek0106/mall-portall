"""Who may use /api/admin/. Checked here only: the admin/ frontend merely hides menus (task 2026-12-18).

Every view needs a staff panel user (superadmin, content manager or analyst; never a tenant, never Basic auth)
whose session passed the second factor, plus the role permission from accounts/roles.py (unchanged, 2026-12-18).
"""
from rest_framework.permissions import BasePermission, DjangoModelPermissions

from accounts.roles import ANALYST, CONTENT_MANAGER, TENANT


def is_panel_user(user):
    if not user or not user.is_authenticated or not user.is_active:
        return False
    if user.is_superuser:
        return True
    # The tenant works in Telegram (task: "ijarachi panelga kirmaydi"), even if their account is staff for the cabinet.
    return user.is_staff and not user.groups.filter(name=TENANT).exists()


def role_of(user):
    if user.is_superuser:
        return "superadmin"
    names = set(user.groups.values_list("name", flat=True))
    if CONTENT_MANAGER in names:
        return "content_manager"
    if ANALYST in names:
        return "analyst"
    return None


class PanelUser(BasePermission):
    """Logged in with password AND the second factor in this session."""

    message = "Login and the two-factor code are required."

    def has_permission(self, request, view):
        user = request.user
        return is_panel_user(user) and getattr(user, "is_verified", lambda: False)()


class PanelUserBeforeOtp(BasePermission):
    """Password step done; the code step may still be missing (me, logout, the 2FA screens)."""

    def has_permission(self, request, view):
        return is_panel_user(request.user)


class ModelPerms(DjangoModelPermissions):
    """Django model permissions, and reading needs view_* too (DRF's default lets any user read).

    Extra actions name their own permission in `action_permissions` (approve -> change_submission), because by
    the HTTP method alone every POST would ask for add_* (a content manager may approve but never add a submission).
    """

    perms_map = {
        **DjangoModelPermissions.perms_map,
        "GET": ["%(app_label)s.view_%(model_name)s"],
        "HEAD": ["%(app_label)s.view_%(model_name)s"],
    }

    def has_permission(self, request, view):
        wanted = getattr(view, "action_permissions", {}).get(getattr(view, "action", None))
        if wanted is not None:
            return bool(request.user and request.user.has_perms(wanted))
        return super().has_permission(request, view)


def needs(*perms):
    """A permission class for views without a model: needs("analytics.view_report")."""

    class Needs(BasePermission):
        def has_permission(self, request, view):
            return request.user.has_perms(perms)

    Needs.__name__ = "Needs_" + "_".join(p.replace(".", "_") for p in perms)
    return Needs


class SuperadminOnly(BasePermission):
    """Users and roles (developer's table: only the superadmin)."""

    def has_permission(self, request, view):
        return bool(request.user.is_superuser)
