from django.contrib import admin
from django.core.exceptions import PermissionDenied
from django.template.response import TemplateResponse

from .models import Event, Report
from .reports import PERIODS, build_report


@admin.register(Report)
class ReportAdmin(admin.ModelAdmin):
    """'Hisobotlar': one read-only page (TZ 3: per day / week / month). Who sees it: accounts/roles.py."""

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False

    def changelist_view(self, request, extra_context=None):
        if not self.has_view_permission(request):
            raise PermissionDenied
        period = request.GET.get("period", "week")
        channel = request.GET.get("channel", "")
        if channel not in dict(Event.CHANNELS):
            channel = ""
        context = {
            **self.admin_site.each_context(request),
            "opts": self.model._meta,
            "title": "Hisobotlar",
            "report": build_report(period, channel),
            "periods": [(key, value[2]) for key, value in PERIODS.items()],
            "channels": Event.CHANNELS,
        }
        return TemplateResponse(request, "admin/analytics/report.html", context)

    def get_urls(self):
        # Only the list page exists; detail pages of single events are not reports.
        return [url for url in super().get_urls() if url.name and url.name.endswith("_changelist")]
