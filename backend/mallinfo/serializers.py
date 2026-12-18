from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from catalog.serializers import TranslatedTextSerializer, file_url, translated

from .models import HomeBanner, MallInfo


class MallInfoSerializer(serializers.ModelSerializer):
    address = serializers.SerializerMethodField()
    working_hours = serializers.SerializerMethodField()
    about = serializers.SerializerMethodField()
    privacy = serializers.SerializerMethodField()

    class Meta:
        model = MallInfo
        fields = ("name", "address", "working_hours", "phone", "telegram", "about", "video_url", "privacy")

    @extend_schema_field(TranslatedTextSerializer)
    def get_privacy(self, obj):
        return translated(obj, "privacy")

    @extend_schema_field(TranslatedTextSerializer)
    def get_about(self, obj):
        return translated(obj, "about")

    @extend_schema_field(TranslatedTextSerializer)
    def get_address(self, obj):
        return translated(obj, "address")

    @extend_schema_field(TranslatedTextSerializer)
    def get_working_hours(self, obj):
        return translated(obj, "working_hours")


class HomeBannerSerializer(serializers.ModelSerializer):
    title = serializers.SerializerMethodField()
    image_url = serializers.SerializerMethodField()

    class Meta:
        model = HomeBanner
        fields = ("id", "title", "image_url", "link_url")

    @extend_schema_field(TranslatedTextSerializer)
    def get_title(self, obj):
        return translated(obj, "title")

    @extend_schema_field(serializers.CharField())
    def get_image_url(self, obj):
        return file_url(obj.image)
