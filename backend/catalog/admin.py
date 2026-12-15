from django.contrib import admin
from modeltranslation.admin import TabbedTranslationAdmin

from .models import Category, Floor, Store, Zone


class ZoneInline(admin.TabularInline):
    model = Zone
    extra = 0
    fields = ("code", "store_name")
    readonly_fields = ("store_name",)

    @admin.display(description="Do'kon")
    def store_name(self, obj):
        store = getattr(obj, "store", None)
        return store.name if store else "bo'sh"


@admin.register(Floor)
class FloorAdmin(TabbedTranslationAdmin):
    list_display = ("number", "name", "svg_file")
    inlines = [ZoneInline]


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
