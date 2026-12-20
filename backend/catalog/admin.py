from django.contrib import admin
from django.contrib.admin.models import LogEntry
from modeltranslation.admin import TabbedTranslationAdmin

from .models import Building, Category, Floor, Product, Store, Zone


class ZoneInline(admin.TabularInline):
    model = Zone
    extra = 0
    fields = ("code", "store_name")
    readonly_fields = ("store_name",)

    @admin.display(description="Do'kon")
    def store_name(self, obj):
        store = getattr(obj, "store", None)
        return store.name if store else "bo'sh"


@admin.register(Building)
class BuildingAdmin(TabbedTranslationAdmin):
    list_display = ("name", "code", "sort_order")


@admin.register(Floor)
class FloorAdmin(TabbedTranslationAdmin):
    list_display = ("building", "number", "name", "svg_file")
    list_filter = ("building",)
    inlines = [ZoneInline]
    # The plan is uploaded only in the staff panel, which cleans the SVG (adminapi/uploads.py clean_svg). An upload
    # here would skip that and reach every visitor of /map as raw markup (independent review 2026-12-19).
    readonly_fields = ("plan",)


@admin.register(Category)
class CategoryAdmin(TabbedTranslationAdmin):
    list_display = ("name", "slug", "sort_order")
    prepopulated_fields = {"slug": ("name_uz",)}


@admin.register(Zone)
class ZoneAdmin(admin.ModelAdmin):
    list_display = ("code", "floor")
    list_filter = ("floor",)
    search_fields = ("code",)


@admin.register(Store)
class StoreAdmin(TabbedTranslationAdmin):
    list_display = ("name", "zone", "is_published", "updated_at")
    list_filter = ("is_published", "categories", "zone__floor")
    search_fields = ("name", "slug")
    prepopulated_fields = {"slug": ("name",)}
    filter_horizontal = ("categories",)
    autocomplete_fields = ("zone",)


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    """Products come from tenants through the bot (bot > Ijarachi oʻzgarishlari); the admin can also edit here."""

    list_display = ("name", "store", "price", "in_stock", "is_published", "updated_at")
    list_filter = ("is_published", "in_stock", "store")
    search_fields = ("name", "store__name")
    autocomplete_fields = ("store",)


@admin.register(LogEntry)
class LogEntryAdmin(admin.ModelAdmin):
    """The change log (PRD F6, business rule 6): who changed what and when. Read only, never deleted."""

    list_display = ("action_time", "user", "content_type", "object_repr", "action_flag", "change_message")
    list_filter = ("action_flag", "content_type", "user")
    search_fields = ("object_repr", "change_message")
    date_hierarchy = "action_time"

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False
