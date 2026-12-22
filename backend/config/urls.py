from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.http import JsonResponse
from django.urls import include, path, re_path
from django.views.static import serve
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView
from rest_framework.permissions import AllowAny, IsAdminUser

from analytics.views import EventCreate
from bot import cabinet
from bot.views import MiniAppSession
from bot.views import webhook as telegram_webhook
from catalog.views import CategoryList, FloorList, StoreDetail, StoreList
from mallinfo.views import HomeBannerList, MallInfoView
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
    path("api/banners", HomeBannerList.as_view()),
    path("api/telegram/webhook", telegram_webhook),
    path("api/telegram/miniapp", MiniAppSession.as_view()),
    # Tenant cabinet in the Mini App: every call carries Telegram's signed data (bot/cabinet.py).
    path("api/telegram/cabinet", cabinet.Cabinet.as_view()),
    path("api/telegram/cabinet/store", cabinet.CabinetStore.as_view()),
    path("api/telegram/cabinet/products", cabinet.CabinetProducts.as_view()),
    path("api/telegram/cabinet/products/<int:pk>", cabinet.CabinetProduct.as_view()),
    path("api/telegram/cabinet/promotions", cabinet.CabinetPromotions.as_view()),
    path("api/telegram/cabinet/promotions/<int:pk>", cabinet.CabinetPromotion.as_view()),
    path("api/telegram/cabinet/requests", cabinet.CabinetRequests.as_view()),
    path("api/events", EventCreate.as_view()),
    # Staff panel API (admin/ frontend): session + CSRF + two-factor code, permissions by role (adminapi/).
    path("api/admin/", include("adminapi.urls")),
    path("api/schema/", SpectacularAPIView.as_view(permission_classes=docs_permissions), name="schema"),
    path(
        "api/docs/",
        SpectacularSwaggerView.as_view(url_name="schema", permission_classes=docs_permissions),
        name="swagger-ui",
    ),
]

# Uploaded files: Django's static() helper works only with DEBUG, so production (SERVE_MEDIA=true, files on the
# Railway volume, OPEN_QUESTIONS #46) adds the same view itself. serve() refuses paths outside MEDIA_ROOT.
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
elif settings.SERVE_MEDIA:
    urlpatterns += [re_path(r"^media/(?P<path>.*)$", serve, {"document_root": settings.MEDIA_ROOT})]
