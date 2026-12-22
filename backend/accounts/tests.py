"""Roles (TZ 5, developer's table 2026-12-18) and who may open /admin/.

These tests protect the security boundary: a content manager must never manage users or roles, an analyst must only
read reports, and only a superadmin opens /admin/. The tenant's own rules are tested in bot/test_cabinet.py.
"""
from django.contrib.auth.models import Group, User
from django.core.management import call_command
from django.test import TestCase

from catalog.models import Store

from .models import TenantAccount
from .testing import login_verified
from .roles import ANALYST, CONTENT_MANAGER, ROLES, TENANT, sync_roles

PASSWORD = "test-only-Pass-123"  # test value for throwaway users in the test database


def make_user(username, group=None, **extra):
    user = User.objects.create_user(username, password=PASSWORD, is_staff=True, **extra)
    if group:
        user.groups.add(Group.objects.get(name=group))
    return user


class RoleTestCase(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("seed_demo", verbosity=0)
        sync_roles()
        cls.store = Store.objects.get(slug="lola-beauty")
        cls.admin = User.objects.create_superuser("boss", password=PASSWORD)
        cls.manager = make_user("manager", CONTENT_MANAGER)
        cls.analyst = make_user("analyst", ANALYST)
        cls.tenant = User.objects.create_user("tenant", password=PASSWORD)
        TenantAccount.objects.create(user=cls.tenant, store=cls.store)

    def as_user(self, user):
        if user.is_superuser:  # /admin/ opens for a superadmin only after the two-factor code
            return login_verified(self.client, user)
        self.client.force_login(user)
        return self.client

    def status(self, user, url):
        return self.as_user(user).get(url).status_code


class RoleSetupTests(RoleTestCase):
    def test_three_groups_exist_and_running_twice_changes_nothing(self):
        before = {g.name: g.permissions.count() for g in Group.objects.all()}
        sync_roles()
        self.assertEqual(before, {g.name: g.permissions.count() for g in Group.objects.all()})
        self.assertEqual(set(ROLES), {CONTENT_MANAGER, ANALYST, TENANT})

    def test_a_permission_ticked_by_hand_is_removed_on_sync(self):
        group = Group.objects.get(name=ANALYST)
        group.permissions.add(*Group.objects.get(name=CONTENT_MANAGER).permissions.all())
        sync_roles()
        self.assertEqual([p.codename for p in group.permissions.all()], ["view_report"])

    def test_content_manager_has_no_user_or_role_permissions(self):
        codenames = Group.objects.get(name=CONTENT_MANAGER).permissions.values_list("content_type__app_label", flat=True)
        self.assertNotIn("auth", set(codenames))
        self.assertNotIn("accounts", set(codenames))

    def test_an_old_tenant_login_is_marked_but_has_no_permissions(self):
        self.assertTrue(self.tenant.groups.filter(name=TENANT).exists())
        self.assertEqual(self.tenant.get_all_permissions(), set())

    def test_deleting_the_store_leaves_no_staff_account_behind(self):
        self.store.delete()
        self.tenant.refresh_from_db()
        self.assertFalse(self.tenant.is_staff)


class AccessTests(RoleTestCase):
    def test_superadmin_manages_users_and_roles(self):
        self.assertEqual(self.status(self.admin, "/admin/auth/user/"), 200)
        self.assertEqual(self.status(self.admin, "/admin/auth/group/"), 200)
        self.assertEqual(self.status(self.admin, "/admin/analytics/report/"), 200)

    def test_nobody_but_a_superadmin_opens_django_admin(self):
        # Staff work in the staff panel (adminapi tests), tenants in the Mini App (bot/test_cabinet.py).
        for user in (self.manager, self.analyst, self.tenant):
            for url in ("/admin/", "/admin/catalog/store/", "/admin/analytics/report/"):
                response = self.as_user(user).get(url)
                self.assertEqual(response.status_code, 302, url)
                self.assertTrue(response["Location"].startswith("/admin/login/"), url)

    def test_a_second_factor_does_not_open_admin_for_a_tenant(self):
        self.assertEqual(login_verified(self.client, self.tenant).get("/admin/").status_code, 302)

    def test_the_old_cabinet_pages_are_gone(self):
        for name in ("mystore", "myproduct", "mypromotion", "myrequest"):
            self.assertEqual(self.status(self.admin, f"/admin/accounts/{name}/"), 404, name)

    def test_the_user_page_shows_an_old_tenant_login_read_only(self):
        page = self.as_user(self.admin).get(f"/admin/auth/user/{self.tenant.pk}/change/")
        self.assertContains(page, "Eski ijarachi logini")
        self.assertNotContains(page, 'name="tenant-0-store"')

    def test_a_visitor_needs_no_account(self):
        self.assertEqual(self.client.get("/api/stores").status_code, 200)
        self.assertEqual(self.client.get("/admin/").status_code, 302)  # to the login page


class DjangoAdminLoginTests(RoleTestCase):
    """Developer's decisions 2026-12-18 and 2026-12-22: /admin/ is for the superadmin with 2FA only; the tenant uses
    the Mini App; the content manager and analyst use the staff panel."""

    def login(self, username, token="", device=""):
        return self.client.post("/admin/login/?next=/admin/", {
            "username": username, "password": PASSWORD, "otp_device": device, "otp_token": token, "next": "/admin/"})

    def test_superadmin_password_alone_is_refused(self):
        response = self.login("boss")
        self.assertEqual(response.status_code, 200)  # the form again, with an error
        self.assertEqual(self.client.get("/admin/").status_code, 302)

    def test_superadmin_with_a_code_gets_in(self):
        from django_otp.oath import TOTP
        from django_otp.plugins.otp_totp.models import TOTPDevice

        device = TOTPDevice.objects.create(user=self.admin, name="phone", confirmed=True)
        token = str(TOTP(device.bin_key, device.step, device.t0, device.digits, device.drift).token()).zfill(6)
        # django-otp asks to pick the device (the login page lists them after the password is checked).
        response = self.login("boss", token, device.persistent_id)
        self.assertEqual(response.status_code, 302, response.context and response.context["form"].errors)
        self.assertEqual(self.client.get("/admin/auth/user/").status_code, 200)

    def test_an_old_password_only_session_of_a_superadmin_does_not_open_admin(self):
        self.client.force_login(self.admin)
        self.assertEqual(self.client.get("/admin/").status_code, 302)

    def test_content_manager_and_analyst_are_sent_to_the_panel(self):
        for user in ("manager", "analyst"):
            response = self.login(user)
            self.assertContains(response, "alohida boshqaruv panelida")
            self.assertNotIn("_auth_user_id", self.client.session)

    def test_tenant_is_sent_to_the_mini_app(self):
        self.assertContains(self.login("tenant"), "Mini App")
        self.assertNotIn("_auth_user_id", self.client.session)
