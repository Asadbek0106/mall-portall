"""The tenant cabinet in the Telegram Mini App (developer's decision 2026-12-22; it replaces the one in /admin/).

Who the tenant is: the request carries Telegram's signed launch data in the X-Telegram-Init-Data header. It is
checked on every call (bot/miniapp.py), then the Telegram id must belong to a BotUser linked to a store by the
one-time code (/ijarachi KOD). There is no login, password, cookie or token, so nothing can be stolen from the site
or replayed after 24 hours, and unlinking the account in the staff panel closes the cabinet on the next call.

The rules are the same as in the bot (TZ 5): only the own store; a change becomes a Submission that a content
manager approves; only a price takes effect at once (PRD U9); a tenant cannot rename or delete (OPEN_QUESTIONS #43).
"""
from django.conf import settings
from django.db import transaction
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import OpenApiParameter, OpenApiResponse, extend_schema, inline_serializer
from rest_framework import serializers
from rest_framework.exceptions import APIException, PermissionDenied
from rest_framework.response import Response
from rest_framework.throttling import SimpleRateThrottle
from rest_framework.views import APIView

from catalog.models import Product, Store
from config.throttling import ScopedRateThrottle
from promotions.models import Promotion

from .miniapp import validate_init_data
from .models import BotUser, Submission
from .review import FIRST_DAY, LAST_DAY, STORE_FIELDS, day_text

HEADER = "X-Telegram-Init-Data"
PAGE_SIZE = 20
MAX_PENDING = 50  # ASSUMPTION: requests of one store waiting at once, so nobody can flood the moderators
MAX_PRICE = 2_147_483_647  # PositiveIntegerField in PostgreSQL
DAY = "%d.%m.%Y"  # the bot's day format in Submission.payload (bot/review.py)


class BadInitData(APIException):
    status_code = 401
    default_detail = "Telegram data is missing, forged or older than a day."
    default_code = "init_data"


class NotLinked(PermissionDenied):
    default_detail = "This Telegram account is not linked to a store."
    default_code = "not_linked"


class TooManyPending(APIException):
    status_code = 409
    default_detail = "Too many requests are already waiting for approval."
    default_code = "too_many_pending"


class TenantThrottle(SimpleRateThrottle):
    """Per Telegram account, for calls whose signature is genuine."""

    scope = "cabinet"

    def get_cache_key(self, request, view):
        return self.cache_format % {"scope": self.scope, "ident": request.telegram_id}


# ---------- what goes out ----------


class StoreOut(serializers.ModelSerializer):
    class Meta:
        model = Store
        fields = ("name", *STORE_FIELDS)


class ProductOut(serializers.ModelSerializer):
    class Meta:
        model = Product
        fields = ("id", "name", "price", "in_stock", "is_published")


class PromotionOut(serializers.ModelSerializer):
    """Days, not times: the tenant works with whole days, the last day included (as in the bot)."""

    start = serializers.SerializerMethodField()
    end = serializers.SerializerMethodField()

    class Meta:
        model = Promotion
        fields = ("id", "title_uz", "title_ru", "conditions_uz", "conditions_ru", "start", "end", "is_published")

    def get_start(self, obj) -> str:
        return iso_day(day_text(obj.starts_at))

    def get_end(self, obj) -> str:
        return iso_day(day_text(obj.ends_at, end=True))


class RequestOut(serializers.ModelSerializer):
    what = serializers.SerializerMethodField()

    class Meta:
        model = Submission
        fields = ("id", "created_at", "kind", "what", "status", "review_note")

    def get_what(self, obj) -> str:
        """The product or promotion it is about; empty for contacts (the kind already says it)."""
        data = obj.payload or {}
        name = data.get("name") or data.get("title")
        if not name and obj.product:
            name = obj.product.name
        if not name and obj.promotion:
            name = obj.promotion.title_uz or obj.promotion.title_ru
        return name or ""


def iso_day(text):
    day, month, year = text.split(".")
    return f"{year}-{month}-{day}"


# ---------- what comes in ----------


class StoreIn(serializers.ModelSerializer):
    """Phone and Telegram are checked by the model's own validators."""

    class Meta:
        model = Store
        fields = STORE_FIELDS


class ProductIn(serializers.Serializer):
    name = serializers.CharField(max_length=120)
    price = serializers.IntegerField(min_value=0, max_value=MAX_PRICE, allow_null=True, default=None)
    in_stock = serializers.BooleanField(default=True)


class ProductChange(serializers.Serializer):
    price = serializers.IntegerField(min_value=0, max_value=MAX_PRICE, allow_null=True, required=False)
    in_stock = serializers.BooleanField(required=False)


class PromotionIn(serializers.Serializer):
    title_uz = serializers.CharField(max_length=150)  # the site's main language may not be empty
    title_ru = serializers.CharField(max_length=150, allow_blank=True, default="")
    conditions_uz = serializers.CharField(max_length=1000, allow_blank=True, default="")
    conditions_ru = serializers.CharField(max_length=1000, allow_blank=True, default="")
    start = serializers.DateField()
    end = serializers.DateField()

    def validate(self, data):
        # On an edit a day that was not sent keeps its current value.
        current = self.context.get("current", {})
        start = data.get("start") or current.get("start")
        end = data.get("end") or current.get("end")
        for key in ("start", "end"):
            if key in data and not FIRST_DAY <= data[key] <= LAST_DAY:
                raise serializers.ValidationError({key: "The day is out of range."})
        if start and end and end < start:
            raise serializers.ValidationError({"end": "The last day is before the first day."})
        return data


# ---------- views ----------

SENT = inline_serializer("CabinetSent", {"sent": serializers.IntegerField(help_text="Submissions waiting for approval")})
ERRORS = {
    400: OpenApiResponse(description="Field errors"),
    401: OpenApiResponse(description="Launch data missing, forged or older than a day: reopen the Mini App"),
    403: OpenApiResponse(description="The Telegram account is not linked to a store"),
    409: OpenApiResponse(description="Too many requests are already waiting for approval"),
}
INIT_DATA = OpenApiParameter(HEADER, str, OpenApiParameter.HEADER, required=True, description="Telegram.WebApp.initData")


class CabinetView(APIView):
    authentication_classes = []  # no cookies are read, so there is nothing for CSRF to abuse
    throttle_scope = "cabinet_forged"

    def get_throttles(self):
        # Genuine calls count per Telegram account; forged ones per address. All visitors share the Next.js server's
        # address, so counting both together would let a stranger's junk lock the tenants out.
        return [TenantThrottle() if self.request.telegram_id else ScopedRateThrottle()]

    def initial(self, request, *args, **kwargs):
        user = validate_init_data(request.headers.get(HEADER, ""), settings.TELEGRAM_BOT_TOKEN)
        request.telegram_id = user["id"] if user else None
        super().initial(request, *args, **kwargs)  # throttles
        if not user:
            raise BadInitData()
        request.bot_user = BotUser.objects.select_related("tenant_store").filter(telegram_id=user["id"]).first()
        if request.bot_user is None or request.bot_user.tenant_store is None:
            raise NotLinked()
        self.store = request.bot_user.tenant_store

    def finalize_response(self, request, response, *args, **kwargs):
        response = super().finalize_response(request, response, *args, **kwargs)
        response["Cache-Control"] = "no-store"  # one tenant's data must never sit in a shared cache
        return response

    def clean(self, serializer_class, partial=False, **kwargs):
        serializer = serializer_class(data=self.request.data, partial=partial, **kwargs)
        serializer.is_valid(raise_exception=True)
        return serializer.validated_data

    def submit(self, kind, payload, **extra):
        waiting = Submission.objects.filter(store=self.store, status=Submission.PENDING)
        if "status" not in extra and waiting.count() >= MAX_PENDING:
            raise TooManyPending()
        return Submission.objects.create(
            store=self.store, sender=self.request.bot_user, kind=kind, payload=payload, **extra
        )


class Cabinet(CabinetView):
    @extend_schema(
        parameters=[INIT_DATA],
        responses={
            200: inline_serializer(
                "CabinetOut",
                {"store": StoreOut(), "products": ProductOut(many=True), "promotions": PromotionOut(many=True)},
            ),
            **ERRORS,
        },
    )
    def get(self, request):
        return Response({
            "store": StoreOut(self.store).data,
            "products": ProductOut(Product.objects.filter(store=self.store).order_by("name", "id"), many=True).data,
            "promotions": PromotionOut(
                Promotion.objects.filter(store=self.store).order_by("-ends_at", "-id"), many=True
            ).data,
        })


class CabinetStore(CabinetView):
    @extend_schema(parameters=[INIT_DATA], request=StoreIn(partial=True), responses={200: SENT, **ERRORS})
    def patch(self, request):
        data = self.clean(StoreIn, partial=True)
        changed = {key: value or "" for key, value in data.items() if (value or "") != (getattr(self.store, key) or "")}
        if changed:
            self.submit(Submission.STORE_INFO, changed)
        return Response({"sent": int(bool(changed))})


class CabinetProducts(CabinetView):
    @extend_schema(parameters=[INIT_DATA], request=ProductIn, responses={201: SENT, **ERRORS})
    def post(self, request):
        data = self.clean(ProductIn)
        self.submit(Submission.PRODUCT_NEW, {key: data[key] for key in ("name", "price", "in_stock")})
        return Response({"sent": 1}, status=201)


class CabinetProduct(CabinetView):
    @extend_schema(
        parameters=[INIT_DATA],
        request=ProductChange,
        responses={
            200: inline_serializer(
                "CabinetProductSent", {"sent": serializers.IntegerField(), "price_changed": serializers.BooleanField()}
            ),
            **ERRORS,
        },
    )
    @transaction.atomic
    def patch(self, request, pk):
        data = self.clean(ProductChange)
        # Locked, so two quick price changes cannot both record the same old price.
        product = get_object_or_404(Product.objects.select_for_update(), pk=pk, store=self.store)
        price_changed = "price" in data and data["price"] != product.price
        if price_changed:
            old, product.price = product.price, data["price"]
            product.save(update_fields=["price", "updated_at"])
            payload = {"old": old, "new": product.price}
            self.submit(Submission.PRODUCT_PRICE, payload, product=product, status=Submission.APPLIED)
        stock_changed = "in_stock" in data and data["in_stock"] != product.in_stock
        if stock_changed:
            self.submit(Submission.PRODUCT_STOCK, {"in_stock": data["in_stock"]}, product=product)
        return Response({"sent": int(stock_changed), "price_changed": price_changed})


class CabinetPromotions(CabinetView):
    @extend_schema(parameters=[INIT_DATA], request=PromotionIn, responses={201: SENT, **ERRORS})
    def post(self, request):
        data = self.clean(PromotionIn)
        self.submit(Submission.PROMO_NEW, {
            "lang": "uz",
            "title": data["title_uz"],
            "conditions": data["conditions_uz"],
            "start": data["start"].strftime(DAY),
            "end": data["end"].strftime(DAY),
            "ru": {"title": data["title_ru"], "conditions": data["conditions_ru"]},
        })
        return Response({"sent": 1}, status=201)


class CabinetPromotion(CabinetView):
    @extend_schema(parameters=[INIT_DATA], request=PromotionIn(partial=True), responses={200: SENT, **ERRORS})
    def patch(self, request, pk):
        promo = get_object_or_404(Promotion, pk=pk, store=self.store)
        days = {"start": day_text(promo.starts_at), "end": day_text(promo.ends_at, end=True)}
        current = {key: serializers.DateField(input_formats=[DAY]).to_internal_value(text) for key, text in days.items()}
        data = self.clean(PromotionIn, partial=True, context={"current": current})
        payload = {}
        for key, value in data.items():  # only what differs, so the moderator sees just the change
            if key in current:
                if value != current[key]:
                    payload[key] = value.strftime(DAY)
            elif value != (getattr(promo, key) or ""):
                field, lang = key.rsplit("_", 1)
                payload.setdefault(lang, {})[field] = value
        if payload:
            self.submit(Submission.PROMO_EDIT, {"lang": "uz", **payload}, promotion=promo)
        return Response({"sent": int(bool(payload))})


class CabinetRequests(CabinetView):
    @extend_schema(
        parameters=[INIT_DATA, OpenApiParameter("page", int)],
        responses={
            200: inline_serializer(
                "CabinetRequestsOut", {"results": RequestOut(many=True), "has_more": serializers.BooleanField()}
            ),
            **ERRORS,
        },
    )
    def get(self, request):
        text = request.query_params.get("page", "1")
        page = int(text) if text.isascii() and text.isdigit() and 0 < len(text) < 6 else 1
        start = (max(page, 1) - 1) * PAGE_SIZE
        rows = list(
            Submission.objects.filter(store=self.store)
            .select_related("product", "promotion")
            .order_by("-created_at", "-id")[start : start + PAGE_SIZE + 1]
        )
        return Response({"results": RequestOut(rows[:PAGE_SIZE], many=True).data, "has_more": len(rows) > PAGE_SIZE})
