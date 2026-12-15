from django.contrib import admin
from django.utils import timezone
from modeltranslation.admin import TabbedTranslationAdmin

from .models import Promotion


@admin.register(Promotion)
class PromotionAdmin(TabbedTranslationAdmin):
    list_display = ("title", "store", "starts_at", "ends_at", "is_published", "status")
    list_filter = ("is_published", "store")
    search_fields = ("title_uz", "title_ru")
    autocomplete_fields = ("store",)

    @admin.display(description="Holat")
    def status(self, obj):
        now = timezone.now()
        if not obj.is_published:
            return "yashirin"
        if obj.starts_at > now:
            return "boshlanmagan"
        if obj.ends_at <= now:
            return "tugagan"
        return "faol"
