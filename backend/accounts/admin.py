"""The tenant cabinet inside the admin (developer's choice, 2026-12-18) and the tenant link on the user page.

A tenant logs in at /admin/ and sees only "Mening doʻkonim", "Mahsulotlarim", "Aksiyalarim" and "Soʻrovlarim".
Nothing they save goes to the site directly (TZ 5: unapproved data is not public): it becomes a Submission that a
content manager approves in "Ijarachi oʻzgarishlari". Only a price takes effect at once, as in the bot (PRD U9,
OPEN_QUESTIONS #9); it is still recorded in the history.
"""
from django.contrib import admin, messages
from django.contrib.auth.admin import UserAdmin
from django.contrib.auth.models import User
from django.http import HttpResponseRedirect
from django.urls import reverse

from bot.admin import summary
from bot.models import Submission

from .models import MyProduct, MyPromotion, MyRequest, MyStore, TenantAccount
from .roles import tenant_store

SENT = "Tasdiqqa yuborildi. Kontent-menejer tasdiqlagach saytda va botda chiqadi."


class TenantAccountInline(admin.StackedInline):
    model = TenantAccount
    can_delete = True
    autocomplete_fields = ("store",)
    extra = 0
    max_num = 1
    verbose_name = "Ijarachi doʻkoni (shu doʻkonni kabinetda boshqaradi)"


admin.site.unregister(User)


@admin.register(User)
class AccountUserAdmin(UserAdmin):
    """Users and roles: only the Superadmin has these permissions (accounts/roles.py)."""

    inlines = [TenantAccountInline]
    list_display = ("username", "first_name", "last_name", "is_active", "is_staff", "is_superuser", "roles", "store")

    @admin.display(description="Rollar")
    def roles(self, obj):
        return ", ".join(g.name for g in obj.groups.all()) or ("Superadmin" if obj.is_superuser else "—")

    @admin.display(description="Ijarachi doʻkoni")
    def store(self, obj):
        account = getattr(obj, "tenant", None)
        return account.store if account else "—"


class CabinetAdmin(admin.ModelAdmin):
    """Shows a tenant only their own store's rows; saving makes a Submission instead of changing the row."""

    store_field = "store"

    def own_store(self, request):
        return tenant_store(request.user)

    def get_queryset(self, request):
        store = self.own_store(request)
        queryset = super().get_queryset(request)
        return queryset.filter(**{self.store_field: store}) if store else queryset.none()

    def has_module_permission(self, request):
        return self.own_store(request) is not None and super().has_module_permission(request)

    def has_view_permission(self, request, obj=None):
        return self.own_store(request) is not None and super().has_view_permission(request, obj)

    def has_add_permission(self, request):
        return self.own_store(request) is not None and super().has_add_permission(request)

    def has_change_permission(self, request, obj=None):
        return self.own_store(request) is not None and super().has_change_permission(request, obj)

    def has_delete_permission(self, request, obj=None):
        return False  # a tenant asks the content manager to remove something

    def submit(self, request, obj, kind, payload, **links):
        Submission.objects.create(
            store=self.own_store(request), author=request.user, kind=kind, payload=payload, **links
        )

    # The row itself is not saved, so Django's own "added" log, related saving and redirect to the row are skipped.
    def save_related(self, request, form, formsets, change):
        pass

    def log_addition(self, request, obj, message):
        pass

    def log_change(self, request, obj, message):
        pass

    def back_to_list(self, request):
        opts = self.model._meta
        return HttpResponseRedirect(reverse(f"admin:{opts.app_label}_{opts.model_name}_changelist"))

    def response_add(self, request, obj, post_url_continue=None):
        return self.back_to_list(request)

    def response_change(self, request, obj):
        return self.back_to_list(request)


@admin.register(MyStore)
class MyStoreAdmin(CabinetAdmin):
    store_field = "pk"
    list_display = ("name", "phone", "telegram", "working_hours_uz")
    fields = ("name", "phone", "telegram", "working_hours_uz", "working_hours_ru")
    readonly_fields = ("name",)

    def get_queryset(self, request):
        store = self.own_store(request)
        return MyStore.objects.filter(pk=store.pk) if store else MyStore.objects.none()

    def has_add_permission(self, request):
        return False

    def save_model(self, request, obj, form, change):
        changed = {field: form.cleaned_data[field] for field in form.changed_data}
        if changed:
            self.submit(request, obj, Submission.STORE_INFO, changed)
            messages.info(request, SENT)
        else:
            messages.info(request, "Hech narsa oʻzgarmadi.")


@admin.register(MyProduct)
class MyProductAdmin(CabinetAdmin):
    list_display = ("name", "price", "in_stock", "is_published")
    fields = ("name", "price", "in_stock")
    search_fields = ("name",)

    def get_readonly_fields(self, request, obj=None):
        return ("name",) if obj else ()  # a new name: add a new product, or ask the content manager

    def save_model(self, request, obj, form, change):
        store = self.own_store(request)
        if not change:
            payload = {"name": obj.name, "price": obj.price, "in_stock": obj.in_stock}
            self.submit(request, obj, Submission.PRODUCT_NEW, payload)
            messages.info(request, SENT)
            return
        product = MyProduct.objects.get(pk=obj.pk, store=store)
        if "price" in form.changed_data:
            old = product.price
            MyProduct.objects.filter(pk=product.pk).update(price=obj.price)
            Submission.objects.create(
                store=store,
                author=request.user,
                kind=Submission.PRODUCT_PRICE,
                product=product,
                payload={"old": old, "new": obj.price},
                status=Submission.APPLIED,
            )
            messages.success(request, "Narx darhol oʻzgardi (tarixda yozildi).")
        if "in_stock" in form.changed_data:
            self.submit(request, obj, Submission.PRODUCT_STOCK, {"in_stock": obj.in_stock}, product=product)
            messages.info(request, SENT)


@admin.register(MyPromotion)
class MyPromotionAdmin(CabinetAdmin):
    list_display = ("title", "starts_at", "ends_at", "is_published")
    fields = ("title_uz", "conditions_uz", "title_ru", "conditions_ru", "starts_at", "ends_at")
    search_fields = ("title_uz", "title_ru")

    def get_form(self, request, obj=None, change=False, **kwargs):
        form = super().get_form(request, obj, change, **kwargs)
        form.base_fields["title_uz"].required = True  # the site's main language may not be empty
        return form

    def save_model(self, request, obj, form, change):
        data = form.cleaned_data
        if not change:
            payload = {
                "lang": "uz",
                "title": data["title_uz"],
                "conditions": data.get("conditions_uz") or "",
                "starts_at": data["starts_at"].isoformat(),
                "ends_at": data["ends_at"].isoformat(),
                "ru": {"title": data.get("title_ru") or "", "conditions": data.get("conditions_ru") or ""},
            }
            self.submit(request, obj, Submission.PROMO_NEW, payload)
            messages.info(request, SENT)
            return
        payload = {"lang": "uz"}
        texts = {"uz": {}, "ru": {}}
        for field in form.changed_data:
            if field in ("starts_at", "ends_at"):
                payload[field] = data[field].isoformat()
            else:
                name, lang = field.rsplit("_", 1)
                texts[lang][name] = data[field] or ""
        payload.update({lang: values for lang, values in texts.items() if values})
        if len(payload) > 1:
            promo = MyPromotion.objects.get(pk=obj.pk)
            self.submit(request, obj, Submission.PROMO_EDIT, payload, promotion=promo)
            messages.info(request, SENT)
        else:
            messages.info(request, "Hech narsa oʻzgarmadi.")


@admin.register(MyRequest)
class MyRequestAdmin(CabinetAdmin):
    """The tenant's history: what was sent, from the bot or here, and what the content manager decided."""

    list_display = ("created_at", "kind", "what", "status", "review_note")
    list_filter = ("status", "kind")
    fields = ("created_at", "kind", "what", "status", "reviewed_at", "review_note")
    readonly_fields = fields

    @admin.display(description="Mazmuni")
    def what(self, obj):
        return summary(obj)

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False
