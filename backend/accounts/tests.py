"""Roles (TZ 5, developer's table 2026-12-18) and the tenant cabinet: each role sees and changes only its part.

These tests protect the security boundary: a tenant must never see or change another store, a content manager
must never manage users or roles, and an analyst must only read reports.
"""
from django.contrib.auth.models import Group, User
from django.core.management import call_command
from django.test import TestCase
from django.utils import timezone

from bot.models import Submission
from bot.review import approve
from catalog.models import Product, Store
from promotions.models import Promotion

from .models import TenantAccount
from .roles import ANALYST, CONTENT_MANAGER, ROLES, TENANT, sync_roles, tenant_store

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
        cls.other = Store.objects.exclude(pk=cls.store.pk).first()
        cls.admin = User.objects.create_superuser("boss", password=PASSWORD)
        cls.manager = make_user("manager", CONTENT_MANAGER)
        cls.analyst = make_user("analyst", ANALYST)
        cls.tenant = User.objects.create_user("tenant", password=PASSWORD)
        TenantAccount.objects.create(user=cls.tenant, store=cls.store)
        cls.mine = Product.objects.create(store=cls.store, name="Atir", price=100000, is_published=True)
        cls.theirs = Product.objects.create(store=cls.other, name="Begona", price=5000, is_published=True)

    def as_user(self, user):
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

    def test_a_tenant_account_gives_staff_and_the_tenant_group_and_removing_it_takes_them(self):
        self.assertTrue(self.tenant.is_staff)
        self.assertTrue(self.tenant.groups.filter(name=TENANT).exists())
        self.assertEqual(tenant_store(self.tenant), self.store)
        self.tenant.tenant.delete()
        self.tenant.refresh_from_db()
        self.assertIsNone(tenant_store(self.tenant))
        self.assertEqual(self.status(self.tenant, "/admin/accounts/myproduct/"), 403)


class AccessTests(RoleTestCase):
    def test_superadmin_manages_users_and_roles(self):
        self.assertEqual(self.status(self.admin, "/admin/auth/user/"), 200)
        self.assertEqual(self.status(self.admin, "/admin/auth/group/"), 200)
        self.assertEqual(self.status(self.admin, "/admin/analytics/report/"), 200)

    def test_content_manager_edits_stores_promotions_and_approvals_but_not_users(self):
        for url in ("/admin/catalog/store/", "/admin/promotions/promotion/", "/admin/bot/submission/",
                    f"/admin/catalog/store/{self.other.pk}/change/"):
            self.assertEqual(self.status(self.manager, url), 200, url)
        for url in ("/admin/auth/user/", "/admin/auth/group/", "/admin/auth/user/add/", "/admin/analytics/report/"):
            self.assertEqual(self.status(self.manager, url), 403, url)

    def test_analyst_only_reads_reports(self):
        self.assertEqual(self.status(self.analyst, "/admin/analytics/report/"), 200)
        for url in ("/admin/catalog/store/", "/admin/promotions/promotion/", "/admin/bot/submission/",
                    "/admin/auth/user/", "/admin/accounts/myproduct/"):
            self.assertEqual(self.status(self.analyst, url), 403, url)
        index = self.as_user(self.analyst).get("/admin/").content.decode()
        self.assertIn("Hisobotlar", index)
        self.assertNotIn("Doʻkonlar", index)

    def test_tenant_sees_only_the_cabinet(self):
        for url in ("/admin/catalog/store/", "/admin/catalog/product/", "/admin/bot/submission/",
                    "/admin/auth/user/", "/admin/analytics/report/"):
            self.assertEqual(self.status(self.tenant, url), 403, url)
        index = self.as_user(self.tenant).get("/admin/").content.decode()
        for name in ("Mening doʻkonim", "Mahsulotlarim", "Aksiyalarim", "Soʻrovlarim"):
            self.assertIn(name, index)

    def test_superadmin_does_not_get_an_empty_cabinet(self):
        self.assertNotIn("Mahsulotlarim", self.as_user(self.admin).get("/admin/").content.decode())

    def test_a_visitor_needs_no_account(self):
        self.assertEqual(self.client.get("/api/stores").status_code, 200)
        self.assertEqual(self.client.get("/admin/").status_code, 302)  # to the login page


class CabinetTests(RoleTestCase):
    def setUp(self):
        self.as_user(self.tenant)

    def test_lists_show_only_the_own_store(self):
        page = self.client.get("/admin/accounts/myproduct/").content.decode()
        self.assertIn("Atir", page)
        self.assertNotIn("Begona", page)
        self.assertEqual(self.client.get(f"/admin/accounts/myproduct/{self.theirs.pk}/change/").status_code, 302)
        self.assertEqual(self.client.get(f"/admin/accounts/mystore/{self.other.pk}/change/").status_code, 302)

    def test_another_stores_product_cannot_be_changed_by_posting(self):
        self.client.post(f"/admin/accounts/myproduct/{self.theirs.pk}/change/", {"price": 1, "in_stock": "on"})
        self.theirs.refresh_from_db()
        self.assertEqual(self.theirs.price, 5000)
        self.assertFalse(Submission.objects.filter(product=self.theirs).exists())

    def test_a_new_product_waits_for_approval(self):
        response = self.client.post("/admin/accounts/myproduct/add/", {"name": "Krem", "price": 45000, "in_stock": "on"})
        self.assertEqual(response.status_code, 302)
        self.assertFalse(Product.objects.filter(name="Krem").exists())  # TZ 5: not public before approval
        sub = Submission.objects.get(kind=Submission.PRODUCT_NEW)
        self.assertEqual((sub.store, sub.author, sub.status), (self.store, self.tenant, Submission.PENDING))
        approve(sub, self.manager)
        self.assertTrue(Product.objects.filter(name="Krem", store=self.store, price=45000).exists())

    def test_price_changes_at_once_and_stock_waits(self):
        self.client.post(f"/admin/accounts/myproduct/{self.mine.pk}/change/", {"price": 90000})  # in_stock unticked
        self.mine.refresh_from_db()
        self.assertEqual((self.mine.price, self.mine.in_stock), (90000, True))
        price = Submission.objects.get(kind=Submission.PRODUCT_PRICE)
        self.assertEqual((price.status, price.payload), (Submission.APPLIED, {"old": 100000, "new": 90000}))
        stock = Submission.objects.get(kind=Submission.PRODUCT_STOCK)
        self.assertEqual((stock.status, stock.payload), (Submission.PENDING, {"in_stock": False}))

    def test_contacts_wait_for_approval_then_change(self):
        self.client.post(
            f"/admin/accounts/mystore/{self.store.pk}/change/",
            {"phone": "+998 90 111 22 33", "telegram": self.store.telegram,
             "working_hours_uz": "09:00–21:00", "working_hours_ru": self.store.working_hours_ru},
        )
        sub = Submission.objects.get(kind=Submission.STORE_INFO)
        self.store.refresh_from_db()
        self.assertNotEqual(self.store.phone, "+998 90 111 22 33")
        self.assertEqual(set(sub.payload), {"phone", "working_hours_uz"})
        approve(sub, self.manager)
        self.store.refresh_from_db()
        self.assertEqual((self.store.phone, self.store.working_hours_uz), ("+998 90 111 22 33", "09:00–21:00"))

    def test_a_bad_phone_is_refused_before_it_reaches_the_admin(self):
        response = self.client.post(f"/admin/accounts/mystore/{self.store.pk}/change/", {"phone": "abc"})
        self.assertEqual(response.status_code, 200)  # the form with an error
        self.assertFalse(Submission.objects.exists())

    def test_a_promotion_in_two_languages_waits_and_is_created_on_approval(self):
        now = timezone.localtime()
        self.client.post("/admin/accounts/mypromotion/add/", {
            "title_uz": "Chegirma 20%", "conditions_uz": "Hamma kremlarga", "title_ru": "Скидка 20%", "conditions_ru": "",
            "starts_at_0": now.strftime("%Y-%m-%d"), "starts_at_1": "00:00:00",
            "ends_at_0": (now + timezone.timedelta(days=5)).strftime("%Y-%m-%d"), "ends_at_1": "00:00:00",
        })
        self.assertFalse(Promotion.objects.filter(title_uz="Chegirma 20%").exists())
        approve(Submission.objects.get(kind=Submission.PROMO_NEW), self.manager)
        promo = Promotion.objects.get(title_uz="Chegirma 20%")
        self.assertEqual((promo.title_ru, promo.conditions_ru, promo.store), ("Скидка 20%", "Hamma kremlarga", self.store))

    def test_a_promotion_that_ends_before_it_starts_is_refused(self):
        response = self.client.post("/admin/accounts/mypromotion/add/", {
            "title_uz": "X", "starts_at_0": "2027-01-10", "starts_at_1": "00:00:00",
            "ends_at_0": "2027-01-01", "ends_at_1": "00:00:00",
        })
        self.assertEqual(response.status_code, 200)
        self.assertFalse(Submission.objects.exists())

    def test_history_shows_own_requests_only_and_cannot_be_deleted(self):
        Submission.objects.create(store=self.other, kind=Submission.PRODUCT_NEW, payload={"name": "Boshqa"})
        Submission.objects.create(store=self.store, kind=Submission.PRODUCT_NEW, payload={"name": "Meniki"})
        page = self.client.get("/admin/accounts/myrequest/").content.decode()
        self.assertIn("Meniki", page)
        self.assertNotIn("Boshqa", page)
        mine = Submission.objects.get(payload__name="Meniki")
        self.assertEqual(self.client.post(f"/admin/accounts/myrequest/{mine.pk}/delete/").status_code, 403)
