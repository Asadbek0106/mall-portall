"""Admin API data shapes. Translated fields are the real columns (name_uz, name_ru): the forms edit both languages."""
from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.utils import timezone
from drf_spectacular.utils import extend_schema_serializer
from rest_framework import serializers

from accounts.roles import ANALYST, CONTENT_MANAGER
from analytics.models import Event
from audit.models import AuditEntry
from bot.admin import summary
from bot.models import BotUser, Submission, TenantInvite
from bot.review import compare
from catalog.models import Building, Category, Floor, Store, StorePhoto, Zone
from mallinfo.models import HomeBanner, MallInfo
from promotions.models import Promotion

from .passwords import password_problems
from .permissions import role_of

User = get_user_model()


class FileUrlMixin:
    def url(self, field):
        # Relative (/media/...): the browser reaches it through the admin/ proxy. An absolute URL would carry
        # the host Django sees behind the proxy (backend:8000), which the browser cannot open.
        return field.url if field else None


class BuildingSerializer(serializers.ModelSerializer):
    class Meta:
        model = Building
        fields = ["id", "code", "name_uz", "name_ru", "sort_order"]


class AdminCategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ["id", "slug", "name_uz", "name_ru", "sort_order"]
        extra_kwargs = {"name_uz": {"required": True, "allow_blank": False}}


class StorePhotoSerializer(FileUrlMixin, serializers.ModelSerializer):
    url = serializers.SerializerMethodField()

    class Meta:
        model = StorePhoto
        fields = ["id", "url", "sort_order"]

    def get_url(self, obj) -> str | None:
        return self.url(obj.image)


class StoreSerializer(serializers.ModelSerializer):
    zone_code = serializers.CharField(source="zone.code", read_only=True, default=None)
    floor = serializers.SerializerMethodField()
    photos = StorePhotoSerializer(many=True, read_only=True)

    class Meta:
        model = Store
        fields = [
            "id", "slug", "name", "description_uz", "description_ru", "product_types_uz", "product_types_ru",
            "working_hours_uz", "working_hours_ru", "categories", "zone", "zone_code", "floor", "phone", "telegram",
            "photo_url", "photos", "is_published", "is_demo", "created_at", "updated_at",
        ]
        read_only_fields = ["is_demo", "created_at", "updated_at"]

    def get_floor(self, obj) -> dict | None:
        if not obj.zone_id:
            return None
        floor = obj.zone.floor
        return {"id": floor.pk, "number": floor.number, "building": floor.building.code if floor.building_id else None}


class AdminZoneSerializer(serializers.ModelSerializer):
    store = serializers.SerializerMethodField()

    class Meta:
        model = Zone
        fields = ["id", "floor", "code", "store"]

    def get_store(self, obj) -> dict | None:
        store = getattr(obj, "store", None)
        return {"id": store.pk, "name": store.name} if store else None


class AdminZoneLinkSerializer(serializers.Serializer):
    store = serializers.PrimaryKeyRelatedField(queryset=Store.objects.all(), allow_null=True)


class AdminFloorSerializer(FileUrlMixin, serializers.ModelSerializer):
    building_code = serializers.CharField(source="building.code", read_only=True, default=None)
    plan_url = serializers.SerializerMethodField()
    zones_count = serializers.IntegerField(source="zones.count", read_only=True)

    class Meta:
        model = Floor
        fields = ["id", "building", "building_code", "number", "name_uz", "name_ru", "svg_file", "plan_url", "zones_count"]
        extra_kwargs = {"name_uz": {"required": True, "allow_blank": False}}

    def get_plan_url(self, obj) -> str | None:
        return self.url(obj.plan)


def promotion_status(promo, now=None):
    """Same rule as the public list (PromotionQuerySet.active): hidden, upcoming, active or ended."""
    now = now or timezone.now()
    if not promo.is_published or (promo.store_id and not promo.store.is_published):
        return "hidden"
    if promo.starts_at > now:
        return "upcoming"
    if promo.ends_at <= now:
        return "ended"
    return "active"


class AdminPromotionSerializer(FileUrlMixin, serializers.ModelSerializer):
    store_name = serializers.CharField(source="store.name", read_only=True, default=None)
    banner_file_url = serializers.SerializerMethodField()
    status = serializers.SerializerMethodField()

    class Meta:
        model = Promotion
        fields = [
            "id", "title_uz", "title_ru", "conditions_uz", "conditions_ru", "starts_at", "ends_at", "store", "store_name",
            "banner_url", "banner_file_url", "is_published", "status", "is_demo", "created_at", "updated_at",
        ]
        read_only_fields = ["is_demo", "created_at", "updated_at"]
        extra_kwargs = {"title_uz": {"required": True, "allow_blank": False}}

    def get_banner_file_url(self, obj) -> str | None:
        return self.url(obj.banner)

    def get_status(self, obj) -> str:
        return promotion_status(obj)

    def validate(self, data):
        starts = data.get("starts_at", getattr(self.instance, "starts_at", None))
        ends = data.get("ends_at", getattr(self.instance, "ends_at", None))
        if starts and ends and ends <= starts:
            raise serializers.ValidationError({"ends_at": "Tugash vaqti boshlanish vaqtidan keyin bo'lishi kerak."})
        return data


class SubmissionListSerializer(serializers.ModelSerializer):
    kind_label = serializers.CharField(source="get_kind_display", read_only=True)
    store_name = serializers.CharField(source="store.name", read_only=True)
    source = serializers.SerializerMethodField()
    summary = serializers.SerializerMethodField()
    reviewed_by = serializers.CharField(source="reviewed_by.username", read_only=True, default=None)

    class Meta:
        model = Submission
        fields = [
            "id", "kind", "kind_label", "status", "store", "store_name", "source", "summary", "created_at",
            "reviewed_by", "reviewed_at", "review_note",
        ]

    def get_source(self, obj) -> str:
        return "cabinet" if obj.author_id else "bot"

    def get_summary(self, obj) -> str:
        if obj.kind == Submission.PRODUCT_PRICE:  # which product, and from what to what
            old, new = (
                "—" if value is None else f"{value:,}".replace(",", " ") if isinstance(value, int) else str(value)
                for value in (obj.payload.get("old"), obj.payload.get("new"))
            )
            return f"{obj.product.name if obj.product else '—'}: {old} → {new}"
        return summary(obj)


class SubmissionDetailSerializer(SubmissionListSerializer):
    changes = serializers.SerializerMethodField()
    before_saved = serializers.SerializerMethodField()

    class Meta(SubmissionListSerializer.Meta):
        fields = SubmissionListSerializer.Meta.fields + ["payload", "changes", "before_saved", "product", "promotion"]

    def get_changes(self, obj) -> list:
        return compare(obj)

    def get_before_saved(self, obj) -> bool:
        """False for rows sent before 2026-12-18: their "old" column shows today's values."""
        return obj.before is not None


class RejectIn(serializers.Serializer):
    reason = serializers.CharField(max_length=200)


class AdminMallInfoSerializer(serializers.ModelSerializer):
    class Meta:
        model = MallInfo
        fields = [
            "name", "address_uz", "address_ru", "working_hours_uz", "working_hours_ru", "phone", "telegram",
            "about_uz", "about_ru", "video_url", "privacy_uz", "privacy_ru", "is_demo",
        ]
        read_only_fields = ["is_demo"]
        extra_kwargs = {"address_uz": {"required": True, "allow_blank": False}, "working_hours_uz": {"required": True, "allow_blank": False}}


# The public API has its own HomeBannerSerializer; a separate schema name keeps both in the OpenAPI schema.
@extend_schema_serializer(component_name="AdminHomeBanner")
class HomeBannerSerializer(FileUrlMixin, serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField()

    class Meta:
        model = HomeBanner
        fields = [
            "id", "title_uz", "title_ru", "image_url", "link_url", "sort_order", "starts_at", "ends_at", "is_published",
            "created_at", "updated_at",
        ]
        read_only_fields = ["created_at", "updated_at"]
        extra_kwargs = {"title_uz": {"required": True, "allow_blank": False}}

    def get_image_url(self, obj) -> str | None:
        return self.url(obj.image)

    def validate(self, data):
        starts = data.get("starts_at", getattr(self.instance, "starts_at", None))
        ends = data.get("ends_at", getattr(self.instance, "ends_at", None))
        if starts and ends and ends <= starts:
            raise serializers.ValidationError({"ends_at": "Tugash vaqti boshlanish vaqtidan keyin bo'lishi kerak."})
        link = data.get("link_url", "")
        if link and not (link.startswith("/") and not link.startswith("//") or link.startswith("https://")):
            raise serializers.ValidationError({"link_url": "Havola /uz/... yoki https:// bilan boshlansin."})
        return data


class InviteSerializer(serializers.ModelSerializer):
    store_name = serializers.CharField(source="store.name", read_only=True)
    command = serializers.SerializerMethodField()
    usable = serializers.SerializerMethodField()
    used_by = serializers.IntegerField(source="used_by.telegram_id", read_only=True, default=None)

    class Meta:
        model = TenantInvite
        fields = ["id", "store", "store_name", "code", "command", "created_at", "expires_at", "used_by", "used_at", "usable"]
        read_only_fields = ["code", "created_at", "expires_at", "used_at"]

    def get_command(self, obj) -> str:
        # What the shop owner sends to the bot today (bot/handlers.py). A t.me deep link: docs/OPEN_QUESTIONS.md #49.
        return f"/ijarachi {obj.code}"

    def get_usable(self, obj) -> bool:
        return obj.usable()


class TenantSerializer(serializers.ModelSerializer):
    store = serializers.IntegerField(source="tenant_store_id", read_only=True)
    store_name = serializers.CharField(source="tenant_store.name", read_only=True)

    class Meta:
        model = BotUser
        fields = ["id", "telegram_id", "store", "store_name", "language", "created_at", "last_seen"]


ROLE_GROUPS = {"content_manager": CONTENT_MANAGER, "analyst": ANALYST}
ROLES = ["superadmin", "content_manager", "analyst"]


class UserSerializer(serializers.ModelSerializer):
    role = serializers.ChoiceField(ROLES, write_only=True)  # read back by to_representation (from groups)
    password = serializers.CharField(write_only=True, required=False, max_length=128, trim_whitespace=False)
    otp_configured = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            "id", "username", "first_name", "last_name", "email", "role", "is_active", "password", "otp_configured",
            "last_login", "date_joined",
        ]
        read_only_fields = ["last_login", "date_joined"]

    def get_otp_configured(self, obj) -> bool:
        from .auth import has_totp

        return has_totp(obj)

    def to_representation(self, obj):
        return {**super().to_representation(obj), "role": role_of(obj)}

    def get_fields(self):
        fields = super().get_fields()
        if self.instance is not None and not isinstance(self.instance, list):
            fields["username"].read_only = True
            fields.pop("password")
        return fields

    def validate(self, data):
        if self.instance is None:
            if not data.get("password"):
                raise serializers.ValidationError({"password": "password_required"})
            try:
                validate_password(data["password"], User(username=data.get("username", "")))
            except DjangoValidationError as error:
                raise serializers.ValidationError({"password": password_problems(error)})
        return data

    def apply_role(self, user, role):
        user.is_staff = True
        user.is_superuser = role == "superadmin"
        user.save()
        user.groups.set([] if role == "superadmin" else [Group.objects.get_or_create(name=ROLE_GROUPS[role])[0]])

    def create(self, data):
        role, password = data.pop("role"), data.pop("password")
        user = User(**data)
        user.set_password(password)
        self.apply_role(user, role)
        return user

    def update(self, user, data):
        role = data.pop("role", None)
        for field, value in data.items():
            setattr(user, field, value)
        if role:
            self.apply_role(user, role)
        else:
            user.save()
        return user


class AuditSerializer(serializers.ModelSerializer):
    action_label = serializers.CharField(source="get_action_display", read_only=True)

    class Meta:
        model = AuditEntry
        fields = ["id", "created_at", "user", "username", "action", "action_label", "object_type", "object_id", "object_repr", "changes"]


CHANNELS = [c for c, _ in Event.CHANNELS]
