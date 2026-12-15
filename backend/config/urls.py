from django.conf import settings
from django.contrib import admin
from django.http import JsonResponse
from django.urls import path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView
from rest_framework.permissions import AllowAny, IsAdminUser

from catalog.views import CategoryList, FloorList, StoreDetail, StoreList
from mallinfo.views import MallInfoView
from promotions.views import ActivePromotionList


def health(request):
    """Used by the host to check that the service is alive; also shows the version."""
    return JsonResponse({"status": "ok", "version": settings.APP_VERSION})


# Swagger: public only when API_DOCS_PUBLIC is on; otherwise staff must log in at /admin/ first.
docs_permissions = [AllowAny] if settings.API_DOCS_PUBLIC else [IsAdminUser]

urlpatterns = [
    path("health", health),
    path("admin/", admin.site.urls),
    path("api/floors", FloorList.as_view()),
    path("api/categories", CategoryList.as_view()),
    path("api/stores", StoreList.as_view()),
    path("api/stores/<slug:slug>", StoreDetail.as_view()),
    path("api/promotions", ActivePromotionList.as_view()),
    path("api/mall", MallInfoView.as_view()),
    path("api/schema/", SpectacularAPIView.as_view(permission_classes=docs_permissions), name="schema"),
    path(
        "api/docs/",
        SpectacularSwaggerView.as_view(url_name="schema", permission_classes=docs_permissions),
        name="swagger-ui",
    ),
]
