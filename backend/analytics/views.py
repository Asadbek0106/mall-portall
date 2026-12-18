"""POST /api/events: the site (through the Next.js /api/events route) reports one analytics event."""
from drf_spectacular.utils import OpenApiResponse, extend_schema
from rest_framework import serializers, status
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from catalog.models import Store

from .models import Event


class EventIn(serializers.Serializer):
    kind = serializers.ChoiceField(choices=Event.KINDS)
    channel = serializers.ChoiceField(choices=[c for c, _ in Event.CHANNELS if c != "bot"], default="site")
    lang = serializers.ChoiceField(choices=["uz", "ru"], required=False)
    store = serializers.SlugField(required=False, max_length=50)
    query = serializers.CharField(required=False, max_length=100, allow_blank=True)
    results = serializers.IntegerField(required=False, min_value=0, max_value=10000)
    contact = serializers.ChoiceField(choices=Event.CONTACTS, required=False)

    def validate(self, data):
        kind = data["kind"]
        if kind in (Event.STORE_VIEW, Event.CONTACT_CLICK) and not data.get("store"):
            raise serializers.ValidationError("store is required")
        if kind == Event.CONTACT_CLICK and not data.get("contact"):
            raise serializers.ValidationError("contact is required")
        if kind == Event.SEARCH and (not data.get("query", "").strip() or data.get("results") is None):
            raise serializers.ValidationError("query and results are required")
        return data


class EventCreate(APIView):
    authentication_classes = []
    permission_classes = []
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "events"

    @extend_schema(request=EventIn, responses={204: None, 400: OpenApiResponse(description="Invalid event")})
    def post(self, request):
        data = EventIn(data=request.data)
        data.is_valid(raise_exception=True)
        d = data.validated_data
        store = None
        if d.get("store"):
            store = Store.objects.published().filter(slug=d["store"]).first()
            if store is None:
                return Response({"error": "unknown store"}, status=status.HTTP_400_BAD_REQUEST)
        Event.objects.create(
            kind=d["kind"],
            channel=d["channel"],
            lang=d.get("lang", ""),
            store=store,
            query=" ".join(d.get("query", "").lower().split())[:100] if d["kind"] == Event.SEARCH else "",
            results=d.get("results") if d["kind"] == Event.SEARCH else None,
            contact=d.get("contact", "") if d["kind"] == Event.CONTACT_CLICK else "",
        )
        return Response(status=status.HTTP_204_NO_CONTENT)


def record(kind, channel="bot", **fields):
    """For server-side callers (the bot). Analytics must never break the real work, so errors are swallowed."""
    try:
        Event.objects.create(kind=kind, channel=channel, **fields)
    except Exception:  # noqa: BLE001
        pass
