from django.urls import path
from rest_framework.routers import SimpleRouter

from . import auth, views

router = SimpleRouter(trailing_slash=False)
router.register("stores", views.StoreViewSet, basename="admin-store")
router.register("buildings", views.BuildingViewSet, basename="admin-building")
router.register("categories", views.CategoryViewSet, basename="admin-category")
router.register("floors", views.FloorViewSet, basename="admin-floor")
router.register("zones", views.ZoneViewSet, basename="admin-zone")
router.register("promotions", views.PromotionViewSet, basename="admin-promotion")
router.register("submissions", views.SubmissionViewSet, basename="admin-submission")
router.register("banners", views.HomeBannerViewSet, basename="admin-banner")
router.register("invites", views.InviteViewSet, basename="admin-invite")
router.register("tenants", views.TenantViewSet, basename="admin-tenant")
router.register("users", views.UserViewSet, basename="admin-user")
router.register("audit", views.AuditViewSet, basename="admin-audit")

urlpatterns = [
    path("auth/csrf", auth.CsrfView.as_view()),
    path("auth/login", auth.LoginView.as_view()),
    path("auth/logout", auth.LogoutView.as_view()),
    path("auth/otp/setup", auth.OtpSetupView.as_view()),
    path("auth/otp/confirm", auth.OtpConfirmView.as_view()),
    path("auth/otp/verify", auth.OtpVerifyView.as_view()),
    path("auth/password", auth.PasswordView.as_view()),
    path("auth/recovery-codes", auth.RecoveryCodesView.as_view()),
    path("me", auth.MeView.as_view()),
    path("dashboard", views.DashboardView.as_view()),
    path("notifications", views.NotificationsView.as_view()),
    path("notifications/seen", views.NotificationsSeenView.as_view()),
    path("mall", views.MallView.as_view()),
    path("analytics", views.AnalyticsView.as_view()),
    path("analytics.csv", views.AnalyticsCsvView.as_view()),
    *router.urls,
]
