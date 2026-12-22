"""The staff panel API (docs/ARCHITECTURE.md §3.2 "API ro'yxati"). Every write goes through audit.record()
in the same transaction as the change."""
import csv
from datetime import datetime, time

from django.contrib.auth import get_user_model
from django.contrib.sessions.models import Session
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import transaction
from django.db.models import Max, Q
from django.http import HttpResponse
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.utils.dateparse import parse_date
from django_otp.plugins.otp_static.models import StaticDevice
from django_otp.plugins.otp_totp.models import TOTPDevice
from drf_spectacular.utils import OpenApiParameter, OpenApiTypes, extend_schema, inline_serializer
from rest_framework import mixins, serializers, status, viewsets
from rest_framework.authentication import SessionAuthentication
from rest_framework.decorators import action
from rest_framework.pagination import PageNumberPagination
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.response import Response

from accounts.roles import TENANT
from analytics.models import Event
from analytics.reports import PERIODS, build_report
from audit.models import AuditEntry
from audit.services import record, snapshot
from bot import review
from bot.models import BotUser, NewsSeen, Submission, TenantInvite
from catalog.models import Building, Category, Floor, Store, StorePhoto, Zone
from mallinfo.models import HomeBanner, MallInfo
from promotions.models import Promotion

from . import serializers as s
from . import store_import
from .auth import PanelView
from .permissions import ModelPerms, PanelUser, SuperadminOnly, needs
from .uploads import clean_image, clean_svg, zone_shapes

User = get_user_model()
FORBIDDEN = {"detail": "Ruxsat yo'q."}


class Pages(PageNumberPagination):
    page_size = 20
    page_size_query_param = "page_size"
    max_page_size = 100


class FileIn(serializers.Serializer):
    file = serializers.FileField()


class AuditedViewSet(viewsets.ModelViewSet):
    """CRUD where every create / update / delete writes an audit entry with old -> new values."""

    authentication_classes = [SessionAuthentication]
    permission_classes = [PanelUser, ModelPerms]
    pagination_class = Pages
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]

    @transaction.atomic
    def perform_create(self, serializer):
        obj = serializer.save()
        record(self.request.user, AuditEntry.CREATE, obj, None, snapshot(obj))

    @transaction.atomic
    def perform_update(self, serializer):
        before = snapshot(serializer.instance)
        obj = serializer.save()
        record(self.request.user, AuditEntry.UPDATE, obj, before, snapshot(obj))

    @transaction.atomic
    def perform_destroy(self, obj):
        before, pk, label, object_type = snapshot(obj), obj.pk, str(obj), obj._meta.label_lower
        obj.delete()
        record(self.request.user, AuditEntry.DELETE, None, before, None, object_type=object_type, object_id=pk, object_repr=label)

    def save_file(self, obj, field, content):
        """Replace one file field and log it (old name -> new name)."""
        old = getattr(obj, field).name or None
        getattr(obj, field).save(content.name, content, save=True)
        record(self.request.user, AuditEntry.UPLOAD, obj, changes={field: [old, getattr(obj, field).name]})


# ---- Reference data ----


class BuildingViewSet(AuditedViewSet):
    queryset = Building.objects.all()
    serializer_class = s.BuildingSerializer
    http_method_names = ["get", "head", "options"]
    pagination_class = None


class CategoryViewSet(AuditedViewSet):
    queryset = Category.objects.all()
    serializer_class = s.AdminCategorySerializer
    http_method_names = ["get", "post", "patch", "head", "options"]
    pagination_class = None


# ---- Stores ----


@extend_schema(
    parameters=[
        OpenApiParameter("q", str, description="Name, slug or phone contains"),
        OpenApiParameter("floor", int, description="Floor id"),
        OpenApiParameter("building", str, description="Building code, e.g. B"),
        OpenApiParameter("category", str, description="Category slug"),
        OpenApiParameter("status", str, enum=["published", "hidden"]),
        OpenApiParameter("ordering", str, enum=["name", "-name", "updated_at", "-updated_at"]),
    ]
)
class StoreViewSet(AuditedViewSet):
    serializer_class = s.StoreSerializer
    queryset = Store.objects.all()
    action_permissions = {
        "add_photo": ["catalog.change_store"],
        "delete_photo": ["catalog.change_store"],
        "import_file": ["catalog.add_store", "catalog.change_store"],
    }

    def get_queryset(self):
        qs = Store.objects.select_related("zone__floor__building").prefetch_related("categories", "photos")
        p = self.request.query_params
        if p.get("q"):
            q = p["q"].strip()
            qs = qs.filter(Q(name__icontains=q) | Q(slug__icontains=q) | Q(phone__icontains=q))
        if p.get("floor"):
            qs = qs.filter(zone__floor_id=p["floor"]) if p["floor"].isdigit() else qs.none()
        if p.get("building"):
            qs = qs.filter(zone__floor__building__code=p["building"])
        if p.get("category"):
            qs = qs.filter(categories__slug=p["category"]).distinct()
        if p.get("status") in ("published", "hidden"):
            qs = qs.filter(is_published=p["status"] == "published")
        ordering = p.get("ordering")
        return qs.order_by(ordering if ordering in ("name", "-name", "updated_at", "-updated_at") else "name")

    @extend_schema(request={"multipart/form-data": FileIn}, responses=s.StorePhotoSerializer)
    @action(detail=True, methods=["post"], url_path="photos", parser_classes=[MultiPartParser, FormParser])
    @transaction.atomic
    def add_photo(self, request, pk=None):
        store = self.get_object()
        image = clean_image(request.FILES.get("file"), f"store-{store.pk}")
        photo = StorePhoto.objects.create(store=store, image=image, sort_order=store.photos.count())
        record(request.user, AuditEntry.UPLOAD, store, changes={"photos": [None, photo.image.name]})
        return Response(s.StorePhotoSerializer(photo, context={"request": request}).data, status=status.HTTP_201_CREATED)

    @extend_schema(request={"multipart/form-data": store_import.ImportIn}, responses={200: OpenApiTypes.OBJECT})
    @action(detail=False, methods=["post"], url_path="import", parser_classes=[MultiPartParser, FormParser])
    def import_file(self, request):
        """CSV/Excel import: apply=false only checks and returns a row-by-row preview; apply=true saves all or nothing."""
        data = store_import.ImportIn(data=request.data)
        data.is_valid(raise_exception=True)
        try:
            rows = store_import.read_rows(data.validated_data["file"])
        except store_import.FileProblem as exc:
            return Response({"file_error": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        results = store_import.check(rows)
        invalid = sum(1 for r in results if r["errors"])
        answer = {
            "rows": [{k: v for k, v in r.items() if k != "serializer"} for r in results],
            "summary": {
                "create": sum(1 for r in results if r["action"] == "create" and not r["errors"]),
                "update": sum(1 for r in results if r["action"] == "update" and not r["errors"]),
                "unchanged": sum(1 for r in results if r["action"] == "unchanged" and not r["errors"]),
                "invalid": invalid,
            },
            "applied": False,
        }
        if data.validated_data["apply"]:
            if invalid or not results:
                return Response(answer, status=status.HTTP_400_BAD_REQUEST)
            store_import.apply(results, request.user)
            answer["applied"] = True
        return Response(answer)

    @extend_schema(request=None, responses={204: None})
    @action(detail=True, methods=["delete"], url_path=r"photos/(?P<photo_id>\d+)")
    @transaction.atomic
    def delete_photo(self, request, pk=None, photo_id=None):
        store = self.get_object()
        photo = get_object_or_404(StorePhoto, pk=photo_id, store=store)
        name = photo.image.name
        photo.delete()
        record(request.user, AuditEntry.UPDATE, store, changes={"photos": [name, None]})
        return Response(status=status.HTTP_204_NO_CONTENT)


# ---- Floors, zones, plans ----


class FloorViewSet(AuditedViewSet):
    queryset = Floor.objects.select_related("building").prefetch_related("zones")
    serializer_class = s.AdminFloorSerializer
    pagination_class = None
    http_method_names = ["get", "post", "patch", "head", "options"]
    action_permissions = {"upload_plan": ["catalog.change_floor"], "zones": ["catalog.view_zone"]}

    @extend_schema(request={"multipart/form-data": FileIn}, responses=OpenApiTypes.OBJECT)
    @action(detail=True, methods=["post"], url_path="plan", parser_classes=[MultiPartParser, FormParser])
    @transaction.atomic
    def upload_plan(self, request, pk=None):
        floor = self.get_object()
        prefix = f"{floor.building.code}-{floor.number}" if floor.building_id else f"floor-{floor.number}"
        content, ids = clean_svg(request.FILES.get("file"), prefix)
        self.save_file(floor, "plan", content)
        shapes = set(zone_shapes(ids))
        zones = set(floor.zones.values_list("code", flat=True))
        return Response(
            {
                "floor": s.AdminFloorSerializer(floor, context={"request": request}).data,
                "shapes": sorted(shapes),
                # Zones of this floor with no shape in the new plan: they would not show on the map.
                "zones_without_shape": sorted(zones - shapes),
                "shapes_without_zone": sorted(shapes - zones),
            }
        )

    @extend_schema(responses=s.AdminZoneSerializer(many=True))
    @action(detail=True, methods=["get"], url_path="zones")
    def zones(self, request, pk=None):
        floor = self.get_object()
        return Response(s.AdminZoneSerializer(floor.zones.select_related("store"), many=True).data)


class ZoneViewSet(AuditedViewSet):
    queryset = Zone.objects.select_related("floor", "store")
    serializer_class = s.AdminZoneSerializer
    pagination_class = None
    http_method_names = ["get", "post", "patch", "head", "options"]
    action_permissions = {"link_store": ["catalog.change_zone", "catalog.change_store"]}

    @extend_schema(request=s.AdminZoneLinkSerializer, responses=s.AdminZoneSerializer)
    @action(detail=True, methods=["post"], url_path="store")
    @transaction.atomic
    def link_store(self, request, pk=None):
        """Put a store on this zone (or {"store": null} to free it). One store per zone, one zone per store."""
        zone = self.get_object()
        data = s.AdminZoneLinkSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        new = data.validated_data["store"]
        old = Store.objects.filter(zone=zone).first()
        if old and old != new:
            old.zone = None
            old.save()
            record(request.user, AuditEntry.UPDATE, old, changes={"zone": [zone.pk, None]})
        if new and new.zone_id != zone.pk:
            previous = new.zone_id
            new.zone = zone
            new.save()
            record(request.user, AuditEntry.UPDATE, new, changes={"zone": [previous, zone.pk]})
        zone = Zone.objects.select_related("store").get(pk=zone.pk)
        return Response(s.AdminZoneSerializer(zone).data)


# ---- Promotions ----


@extend_schema(
    parameters=[
        OpenApiParameter("status", str, enum=["active", "upcoming", "ended", "hidden"]),
        OpenApiParameter("store", int),
        OpenApiParameter("q", str),
    ]
)
class PromotionViewSet(AuditedViewSet):
    serializer_class = s.AdminPromotionSerializer
    queryset = Promotion.objects.all()
    action_permissions = {"upload_banner": ["promotions.change_promotion"]}

    def get_queryset(self):
        qs = Promotion.objects.select_related("store").order_by("-starts_at", "-id")
        p, now = self.request.query_params, timezone.now()
        visible = Q(is_published=True) & (Q(store__isnull=True) | Q(store__is_published=True))
        wanted = {
            "active": Promotion.objects.active(now),
            "upcoming": Promotion.objects.filter(visible, starts_at__gt=now),
            "ended": Promotion.objects.filter(visible, starts_at__lte=now, ends_at__lte=now),
            "hidden": Promotion.objects.exclude(visible),
        }.get(p.get("status"))
        if wanted is not None:
            qs = qs.filter(pk__in=wanted.values("pk"))
        if p.get("store", "").isdigit():
            qs = qs.filter(store_id=p["store"])
        if p.get("q"):
            q = p["q"].strip()
            qs = qs.filter(Q(title_uz__icontains=q) | Q(title_ru__icontains=q) | Q(store__name__icontains=q))
        return qs

    @extend_schema(request={"multipart/form-data": FileIn}, responses=s.AdminPromotionSerializer)
    @action(detail=True, methods=["post"], url_path="banner", parser_classes=[MultiPartParser, FormParser])
    @transaction.atomic
    def upload_banner(self, request, pk=None):
        promo = self.get_object()
        self.save_file(promo, "banner", clean_image(request.FILES.get("file"), f"promo-{promo.pk}"))
        return Response(s.AdminPromotionSerializer(promo, context={"request": request}).data)


# ---- Moderation ----


@extend_schema(
    parameters=[
        OpenApiParameter("status", str, enum=[c for c, _ in Submission.STATUSES]),
        OpenApiParameter("kind", str, enum=[c for c, _ in Submission.KINDS]),
        OpenApiParameter("store", int),
    ]
)
class SubmissionViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    authentication_classes = [SessionAuthentication]
    permission_classes = [PanelUser, ModelPerms]
    pagination_class = Pages
    queryset = Submission.objects.all()
    action_permissions = {"approve": ["bot.change_submission"], "reject": ["bot.change_submission"]}

    def get_serializer_class(self):
        return s.SubmissionListSerializer if self.action == "list" else s.SubmissionDetailSerializer

    def get_queryset(self):
        qs = Submission.objects.select_related("store", "product", "promotion", "reviewed_by").order_by("-created_at")
        p = self.request.query_params
        if p.get("status"):
            qs = qs.filter(status=p["status"])
        if p.get("kind"):
            qs = qs.filter(kind=p["kind"])
        if p.get("store", "").isdigit():
            qs = qs.filter(store_id=p["store"])
        return qs

    def decide(self, request, decide, action_name, **kwargs):
        pk = self.get_object().pk
        try:
            with transaction.atomic():
                sub = Submission.objects.select_for_update().get(pk=pk)
                rows = review.compare(sub)  # before deciding: "old" is still the value being replaced
                decide(sub, request.user, **kwargs)
                changes = {row["field"]: [row["old"], row["new"]] for row in rows}
                changes["status"] = [Submission.PENDING, sub.status]
                if kwargs.get("note"):
                    changes["review_note"] = [None, kwargs["note"]]
                record(request.user, action_name, sub, changes=changes)
        except review.ReviewError as error:
            return Response({"detail": str(error)}, status=status.HTTP_409_CONFLICT)
        except (DjangoValidationError, KeyError, ValueError) as error:
            # A payload that no longer fits (e.g. dates): nothing is applied, the row stays pending.
            return Response({"detail": f"Qo'llab bo'lmadi: {error}"}, status=status.HTTP_400_BAD_REQUEST)
        sub = self.get_queryset().get(pk=pk)
        return Response(s.SubmissionDetailSerializer(sub).data)

    @extend_schema(request=None, responses=s.SubmissionDetailSerializer)
    @action(detail=True, methods=["post"])
    def approve(self, request, pk=None):
        return self.decide(request, review.approve, AuditEntry.APPROVE)

    @extend_schema(request=s.RejectIn, responses=s.SubmissionDetailSerializer)
    @action(detail=True, methods=["post"])
    def reject(self, request, pk=None):
        data = s.RejectIn(data=request.data)
        data.is_valid(raise_exception=True)  # a reason is required (task: "rad etish sababi bilan")
        return self.decide(request, review.reject, AuditEntry.REJECT, note=data.validated_data["reason"])


# ---- Content ----


class MallView(PanelView):
    @extend_schema(responses=s.AdminMallInfoSerializer)
    def get(self, request):
        if not request.user.has_perm("mallinfo.view_mallinfo"):
            return Response(FORBIDDEN, status=status.HTTP_403_FORBIDDEN)
        mall = MallInfo.load()
        if mall is None:
            return Response({"detail": "Hali kiritilmagan."}, status=status.HTTP_404_NOT_FOUND)
        return Response(s.AdminMallInfoSerializer(mall).data)

    @extend_schema(request=s.AdminMallInfoSerializer, responses=s.AdminMallInfoSerializer)
    @transaction.atomic
    def patch(self, request):
        if not request.user.has_perm("mallinfo.change_mallinfo"):
            return Response(FORBIDDEN, status=status.HTTP_403_FORBIDDEN)
        mall = MallInfo.load()
        before = snapshot(mall) if mall else None
        data = s.AdminMallInfoSerializer(mall, data=request.data, partial=mall is not None)
        data.is_valid(raise_exception=True)
        mall = data.save()
        record(request.user, AuditEntry.UPDATE if before else AuditEntry.CREATE, mall, before, snapshot(mall))
        return Response(s.AdminMallInfoSerializer(mall).data)


class MallPerms(ModelPerms):
    """Home banners are part of the mall's content: the same permission as the mall info (roles.py unchanged)."""

    def has_permission(self, request, view):
        wanted = "mallinfo.view_mallinfo" if request.method in ("GET", "HEAD", "OPTIONS") else "mallinfo.change_mallinfo"
        return request.user.has_perm(wanted)


class HomeBannerViewSet(AuditedViewSet):
    queryset = HomeBanner.objects.all()
    serializer_class = s.HomeBannerSerializer
    permission_classes = [PanelUser, MallPerms]
    pagination_class = None

    @extend_schema(request={"multipart/form-data": FileIn}, responses=s.HomeBannerSerializer)
    @action(detail=True, methods=["post"], url_path="image", parser_classes=[MultiPartParser, FormParser])
    @transaction.atomic
    def upload_image(self, request, pk=None):
        banner = self.get_object()
        self.save_file(banner, "image", clean_image(request.FILES.get("file"), f"banner-{banner.pk}"))
        return Response(s.HomeBannerSerializer(banner, context={"request": request}).data)


# ---- Tenants ----


class InviteViewSet(AuditedViewSet):
    queryset = TenantInvite.objects.select_related("store", "used_by")
    serializer_class = s.InviteSerializer
    http_method_names = ["get", "post", "delete", "head", "options"]


class TenantViewSet(mixins.ListModelMixin, viewsets.GenericViewSet):
    """Telegram accounts linked to a store (bot.BotUser.tenant_store)."""

    authentication_classes = [SessionAuthentication]
    permission_classes = [PanelUser, ModelPerms]
    pagination_class = Pages
    serializer_class = s.TenantSerializer
    queryset = BotUser.objects.filter(tenant_store__isnull=False).select_related("tenant_store").order_by("tenant_store__name")
    action_permissions = {"unlink": ["bot.change_botuser"]}

    @extend_schema(request=None, responses=s.TenantSerializer)
    @action(detail=True, methods=["post"])
    @transaction.atomic
    def unlink(self, request, pk=None):
        tenant = self.get_object()
        data = s.TenantSerializer(tenant).data
        record(request.user, AuditEntry.UPDATE, tenant, changes={"tenant_store": [tenant.tenant_store_id, None]})
        tenant.tenant_store = None
        tenant.reset()
        tenant.save()
        return Response({**data, "store": None, "store_name": None})


# ---- Users (superadmin only) ----


USER_FIELDS = ["username", "first_name", "last_name", "email", "is_active", "is_superuser", "groups"]


def end_sessions(user):
    """Log the user out everywhere (sessions are stored in the database)."""
    for session in Session.objects.filter(expire_date__gt=timezone.now()):
        if str(session.get_decoded().get("_auth_user_id")) == str(user.pk):
            session.delete()


class UserViewSet(AuditedViewSet):
    permission_classes = [PanelUser, SuperadminOnly]
    serializer_class = s.UserSerializer
    http_method_names = ["get", "post", "patch", "head", "options"]  # no delete: deactivate instead (PRD §16 A8)

    def get_queryset(self):
        tenants = User.objects.filter(is_superuser=False, groups__name=TENANT).values("pk")
        return (
            User.objects.filter(Q(is_superuser=True) | Q(is_staff=True))
            .exclude(pk__in=tenants)
            .prefetch_related("groups")
            .order_by("username")
        )

    @transaction.atomic
    def perform_create(self, serializer):
        user = serializer.save()
        record(self.request.user, AuditEntry.CREATE, user, None, snapshot(user, USER_FIELDS))

    @transaction.atomic
    def perform_update(self, serializer):
        user, me = serializer.instance, self.request.user
        data = serializer.validated_data
        if user.pk == me.pk and ("role" in data or data.get("is_active") is False):
            raise serializers.ValidationError({"detail": "O'z rolingizni o'zgartira yoki o'zingizni o'chira olmaysiz."})
        before = snapshot(user, USER_FIELDS)
        user = serializer.save()
        after = snapshot(user, USER_FIELDS)
        record(me, AuditEntry.UPDATE, user, before, after)
        if not user.is_active or before["groups"] != after["groups"] or before["is_superuser"] != after["is_superuser"]:
            end_sessions(user)  # a deactivated user or a changed role must log in again

    @extend_schema(request=None, responses=s.UserSerializer)
    @action(detail=True, methods=["post"], url_path="reset-2fa")
    @transaction.atomic
    def reset_2fa(self, request, pk=None):
        """Lost phone: remove the app and the recovery codes; the user sets up 2FA again at the next login."""
        user = self.get_object()
        TOTPDevice.objects.filter(user=user).delete()
        StaticDevice.objects.filter(user=user).delete()
        end_sessions(user)
        record(request.user, AuditEntry.OTP, user, changes={"totp": ["connected", None]})
        return Response(s.UserSerializer(user).data)

    @extend_schema(request=None, responses=s.UserSerializer)
    @action(detail=True, methods=["post"], url_path="logout-all")
    @transaction.atomic
    def logout_all(self, request, pk=None):
        user = self.get_object()
        end_sessions(user)
        record(request.user, AuditEntry.LOGOUT, user, changes={"sessions": ["all", None]})
        return Response(s.UserSerializer(user).data)


# ---- Analytics, dashboard, audit ----


PERIOD = OpenApiParameter("period", str, enum=list(PERIODS))
CHANNEL = OpenApiParameter("channel", str, enum=s.CHANNELS)


def report_args(request):
    period = request.query_params.get("period", "week")
    channel = request.query_params.get("channel", "")
    return (period if period in PERIODS else "week"), (channel if channel in s.CHANNELS else "")


def report_json(report):
    return {
        **report,
        "since": report["since"].isoformat(),
        "rows": [{**r, "bucket": r["bucket"].isoformat()} for r in report["rows"]],
        "content_gaps": [{"store": name, "missing": missing} for name, missing in report["content_gaps"]],
    }


CSV_COLUMNS = [
    ("label", "Davr"), ("pages", "Sahifa ko'rishlar"), ("searches", "Qidiruvlar"), ("found", "Topilgan"), ("found_pct", "Topilgan %"),
    ("views", "Kartochka ko'rishlar"), ("contacts", "Aloqa bosishlar"), ("promos", "Aksiya ko'rishlar"),
    ("view_per_search", "Qidiruv -> kartochka %"), ("contact_per_view", "Kartochka -> aloqa %"),
]


def csv_cell(value):
    """Spreadsheet formula injection guard: text starting with = + - @ is opened as a formula by Excel."""
    text = "" if value is None else str(value)
    return "'" + text if text[:1] in ("=", "+", "-", "@", "\t", "\r") else text


class AnalyticsView(PanelView):
    permission_classes = [PanelUser, needs("analytics.view_report")]

    @extend_schema(parameters=[PERIOD, CHANNEL], responses=OpenApiTypes.OBJECT)
    def get(self, request):
        period, channel = report_args(request)
        return Response(report_json(build_report(period, channel)))


class AnalyticsCsvView(PanelView):
    permission_classes = [PanelUser, needs("analytics.view_report")]

    @extend_schema(parameters=[PERIOD, CHANNEL], responses={(200, "text/csv"): OpenApiTypes.STR})
    def get(self, request):
        period, channel = report_args(request)
        report = build_report(period, channel)
        response = HttpResponse(content_type="text/csv; charset=utf-8")
        name = f"analytics-{period}{'-' + channel if channel else ''}.csv"
        response["Content-Disposition"] = f'attachment; filename="{name}"'
        response.write("\ufeff")  # BOM: Excel then opens oʻ and Cyrillic correctly
        writer = csv.writer(response)
        writer.writerow([title for _, title in CSV_COLUMNS])
        for row in [*report["rows"], {**report["total"], "label": "Jami"}]:
            writer.writerow([csv_cell(row.get(key)) for key, _ in CSV_COLUMNS])
        return response


DASHBOARD_DAYS = {"day": 0, "week": 6, "month": 29}  # today; today + 6 days back; today + 29 days back


class DashboardView(PanelView):
    """Cards by role (PRD §16 A3): numbers need analytics.view_report; moderation and promotions need their view rights."""

    @extend_schema(parameters=[OpenApiParameter("period", str, enum=list(DASHBOARD_DAYS))], responses=OpenApiTypes.OBJECT)
    def get(self, request):
        user = request.user
        period = request.query_params.get("period", "week")
        period = period if period in DASHBOARD_DAYS else "week"
        today = timezone.localtime().replace(hour=0, minute=0, second=0, microsecond=0)
        since = today - timezone.timedelta(days=DASHBOARD_DAYS[period])
        cards = {}
        if user.has_perm("analytics.view_report"):
            events = Event.objects.filter(created_at__gte=since)
            cards["page_views"] = events.filter(kind=Event.PAGE_VIEW).count()
            cards["searches"] = events.filter(kind=Event.SEARCH).count()
            cards["store_views"] = events.filter(kind=Event.STORE_VIEW).count()
            cards["phone_clicks"] = events.filter(kind=Event.CONTACT_CLICK, contact="phone").count()
            cards["telegram_clicks"] = events.filter(kind=Event.CONTACT_CLICK, contact="telegram").count()
        if user.has_perm("promotions.view_promotion"):
            cards["active_promotions"] = Promotion.objects.active().count()
        if user.has_perm("bot.view_submission"):
            cards["pending_moderation"] = Submission.objects.filter(status=Submission.PENDING).count()
        return Response({"period": period, "since": since.isoformat(), "cards": cards})


class NotificationsView(PanelView):
    """Every tenant request staff should know about: "pending" waits for a decision, "news" took effect without one
    (a price) and this user has not looked at it yet. The panel asks every half minute, so the answer stays small and
    does not count as activity (config/sessions.py)."""

    permission_classes = [PanelUser, needs("bot.view_submission")]

    @extend_schema(
        responses=inline_serializer(
            "Notifications",
            {
                "pending": serializers.IntegerField(),
                "news": serializers.IntegerField(),
                "latest": inline_serializer(
                    "LatestRequest",
                    {"id": serializers.IntegerField(), "store_name": serializers.CharField(), "kind": serializers.CharField()},
                    allow_null=True,
                ),
            },
        )
    )
    def get(self, request):
        seen = NewsSeen.objects.filter(user=request.user).values_list("submission_id", flat=True).first() or 0
        waiting = Submission.objects.filter(status=Submission.PENDING)
        news = Submission.objects.filter(status=Submission.APPLIED, pk__gt=seen)
        latest = (waiting | news).select_related("store").order_by("-id").first()
        return Response({
            "pending": waiting.count(),
            "news": news.count(),
            "latest": latest and {"id": latest.pk, "store_name": latest.store.name, "kind": latest.kind},
        })


class SeenIn(serializers.Serializer):
    upto = serializers.IntegerField(min_value=1)


class NotificationsSeenView(PanelView):
    """The user looked at the changes without approval, up to this one. Never moves back or past the newest change."""

    permission_classes = [PanelUser, needs("bot.view_submission")]

    @extend_schema(request=SeenIn, responses={204: None})
    def post(self, request):
        data = SeenIn(data=request.data)
        data.is_valid(raise_exception=True)
        newest = Submission.objects.filter(status=Submission.APPLIED).aggregate(newest=Max("pk"))["newest"] or 0
        upto = min(data.validated_data["upto"], newest)
        NewsSeen.objects.get_or_create(user=request.user)
        NewsSeen.objects.filter(user=request.user, submission_id__lt=upto).update(submission_id=upto)
        return Response(status=status.HTTP_204_NO_CONTENT)


def day_bound(text, end=False):
    day = parse_date(text or "") if text else None
    if not day:
        return None
    return timezone.make_aware(datetime.combine(day, time.max if end else time.min))


@extend_schema(
    parameters=[
        OpenApiParameter("user", int),
        OpenApiParameter("action", str, enum=[a for a, _ in AuditEntry.ACTIONS]),
        OpenApiParameter("object_type", str, description="e.g. catalog.store"),
        OpenApiParameter("object_id", str),
        OpenApiParameter("from", OpenApiTypes.DATE),
        OpenApiParameter("to", OpenApiTypes.DATE),
    ]
)
class AuditViewSet(mixins.ListModelMixin, viewsets.GenericViewSet):
    """Read only. Seen by the superadmin and the content manager (PRD §16 A4: their `view_logentry` right)."""

    authentication_classes = [SessionAuthentication]
    permission_classes = [PanelUser, needs("admin.view_logentry")]
    pagination_class = Pages
    serializer_class = s.AuditSerializer

    def get_queryset(self):
        qs = AuditEntry.objects.all()
        p = self.request.query_params
        if p.get("user", "").isdigit():
            qs = qs.filter(user_id=p["user"])
        if p.get("action"):
            qs = qs.filter(action=p["action"])
        if p.get("object_type"):
            qs = qs.filter(object_type=p["object_type"])
        if p.get("object_id"):
            qs = qs.filter(object_id=p["object_id"])
        start, end = day_bound(p.get("from")), day_bound(p.get("to"), end=True)
        if start:
            qs = qs.filter(created_at__gte=start)
        if end:
            qs = qs.filter(created_at__lte=end)
        return qs
