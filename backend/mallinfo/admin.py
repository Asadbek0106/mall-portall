from django.contrib import admin
from modeltranslation.admin import TabbedTranslationAdmin

from .models import MallInfo


@admin.register(MallInfo)
class MallInfoAdmin(TabbedTranslationAdmin):
    list_display = ("name", "phone")

    def has_add_permission(self, request):
        # Only one row is allowed.
        return not MallInfo.objects.exists()

    def has_delete_permission(self, request, obj=None):
        return False
