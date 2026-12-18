from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from promotions.models import Promotion

from .models import Category, Floor, Store

LANGS = ("uz", "ru")


def translated(obj, field):
    """Both languages at once: {"uz": ..., "ru": ...}. The frontend picks one per page."""
    return {lang: getattr(obj, f"{field}_{lang}") or "" for lang in LANGS}


def file_url(field):
    """Relative URL (/media/...) of an uploaded file, or "" when there is none.

    Relative on purpose: the site and the staff panel both proxy /media/* to Django, so the browser stays on
    its own origin (same as the staff panel, see decisions 2026-12-18).
    """
    return field.url if field else ""


class TranslatedTextSerializer(serializers.Serializer):
    """Schema-only: describes {"uz": "...", "ru": "..."} in Swagger."""

    uz = serializers.CharField()
    ru = serializers.CharField()


class BuildingRefSerializer(serializers.Serializer):
    """Schema-only: the block a floor belongs to."""

    code = serializers.CharField(help_text="Block letter, e.g. B.")
    name = TranslatedTextSerializer()


class ZoneSerializer(serializers.Serializer):
    """Schema-only: one map zone and the published store in it (null if empty or hidden)."""

    code = serializers.CharField(help_text="Equals the id of the shape in the floor SVG, e.g. B-2-03.")
    store = serializers.CharField(allow_null=True, help_text="Store slug, or null.")


class StoreRefSerializer(serializers.Serializer):
    """Schema-only: short store reference inside a promotion."""

    slug = serializers.CharField()
    name = serializers.CharField()


class CategorySerializer(serializers.ModelSerializer):
    name = serializers.SerializerMethodField()

    class Meta:
        model = Category
        fields = ("slug", "name")

    @extend_schema_field(TranslatedTextSerializer)
    def get_name(self, obj):
        return translated(obj, "name")


class FloorSerializer(serializers.ModelSerializer):
    building = serializers.SerializerMethodField()
    name = serializers.SerializerMethodField()
    zones = serializers.SerializerMethodField()

    class Meta:
        model = Floor
        fields = ("building", "number", "name", "svg_file", "plan_url", "zones")

    plan_url = serializers.SerializerMethodField()

    @extend_schema_field({"type": "string", "description": "Plan uploaded in the staff panel (cleaned SVG), '' if none: then svg_file is used."})
    def get_plan_url(self, obj):
        return file_url(obj.plan)

    @extend_schema_field(BuildingRefSerializer(allow_null=True))
    def get_building(self, obj):
        b = obj.building
        return {"code": b.code, "name": translated(b, "name")} if b else None

    @extend_schema_field(TranslatedTextSerializer)
    def get_name(self, obj):
        return translated(obj, "name")

    @extend_schema_field(ZoneSerializer(many=True))
    def get_zones(self, obj):
        result = []
        for zone in obj.zones.all():
            store = getattr(zone, "store", None)
            published = store is not None and store.is_published
            result.append({"code": zone.code, "store": store.slug if published else None})
        return result


class StoreListSerializer(serializers.ModelSerializer):
    categories = serializers.SlugRelatedField(many=True, read_only=True, slug_field="slug")
    building = serializers.SerializerMethodField()
    floor = serializers.SerializerMethodField()
    zone = serializers.SerializerMethodField()
    product_types = serializers.SerializerMethodField()
    working_hours = serializers.SerializerMethodField()

    class Meta:
        model = Store
        fields = (
            "slug", "name", "categories", "building", "floor", "zone",
            "product_types", "working_hours", "phone", "telegram", "photo_url",
        )

    photo_url = serializers.SerializerMethodField()

    @extend_schema_field({"type": "string", "description": "First photo uploaded in the staff panel, else the old photo address."})
    def get_photo_url(self, obj):
        photos = list(obj.photos.all())  # prefetched, ordered by sort_order
        return file_url(photos[0].image) if photos else obj.photo_url

    @extend_schema_field({"type": "string", "nullable": True, "description": "Block code (B), null if the store has no zone."})
    def get_building(self, obj):
        return obj.zone.floor.building.code if obj.zone and obj.zone.floor.building else None

    @extend_schema_field({"type": "integer", "nullable": True, "description": "Floor number, null if the store has no zone."})
    def get_floor(self, obj):
        return obj.zone.floor.number if obj.zone else None

    @extend_schema_field({"type": "string", "nullable": True, "description": "Zone code on the map, null if none."})
    def get_zone(self, obj):
        return obj.zone.code if obj.zone else None

    @extend_schema_field(TranslatedTextSerializer)
    def get_product_types(self, obj):
        return translated(obj, "product_types")

    @extend_schema_field(TranslatedTextSerializer)
    def get_working_hours(self, obj):
        return translated(obj, "working_hours")


class PromotionSerializer(serializers.ModelSerializer):
    title = serializers.SerializerMethodField()
    conditions = serializers.SerializerMethodField()
    store = serializers.SerializerMethodField()

    class Meta:
        model = Promotion
        fields = ("id", "title", "conditions", "starts_at", "ends_at", "store", "banner_url")

    banner_url = serializers.SerializerMethodField()

    @extend_schema_field({"type": "string", "description": "Banner uploaded in the staff panel, else the old banner address."})
    def get_banner_url(self, obj):
        return file_url(obj.banner) or obj.banner_url

    @extend_schema_field(TranslatedTextSerializer)
    def get_title(self, obj):
        return translated(obj, "title")

    @extend_schema_field(TranslatedTextSerializer)
    def get_conditions(self, obj):
        return translated(obj, "conditions")

    @extend_schema_field(StoreRefSerializer(allow_null=True))
    def get_store(self, obj):
        return {"slug": obj.store.slug, "name": obj.store.name} if obj.store else None


class StoreDetailSerializer(StoreListSerializer):
    description = serializers.SerializerMethodField()
    promotions = serializers.SerializerMethodField()

    class Meta(StoreListSerializer.Meta):
        fields = StoreListSerializer.Meta.fields + ("description", "photos", "promotions")

    photos = serializers.SerializerMethodField()

    @extend_schema_field({"type": "array", "items": {"type": "string"}, "description": "All uploaded photos, in order."})
    def get_photos(self, obj):
        return [file_url(p.image) for p in obj.photos.all()]

    @extend_schema_field(TranslatedTextSerializer)
    def get_description(self, obj):
        return translated(obj, "description")

    @extend_schema_field(PromotionSerializer(many=True))
    def get_promotions(self, obj):
        return PromotionSerializer(obj.promotions.active(), many=True).data
