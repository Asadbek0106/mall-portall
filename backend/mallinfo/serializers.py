from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from catalog.serializers import TranslatedTextSerializer, translated

from .models import MallInfo


class MallInfoSerializer(serializers.ModelSerializer):
    address = serializers.SerializerMethodField()
    working_hours = serializers.SerializerMethodField()

    class Meta:
        model = MallInfo
        fields = ("name", "address", "working_hours", "phone", "telegram")

    @extend_schema_field(TranslatedTextSerializer)
    def get_address(self, obj):
        return translated(obj, "address")

    @extend_schema_field(TranslatedTextSerializer)
    def get_working_hours(self, obj):
        return translated(obj, "working_hours")
