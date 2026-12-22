import hmac
import json
import logging

from django.conf import settings
from django.http import HttpResponse, HttpResponseForbidden, HttpResponseNotAllowed, HttpResponseNotFound, JsonResponse
from django.views.decorators.csrf import csrf_exempt
from drf_spectacular.utils import OpenApiResponse, extend_schema, inline_serializer
from rest_framework import serializers
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from .handlers import handle_update
from .miniapp import validate_init_data
from .models import BotUser
from .telegram import TelegramError, shared_client

log = logging.getLogger(__name__)


@csrf_exempt  # Telegram cannot send a CSRF token; the secret_token header proves the request is from Telegram.
def webhook(request):
    if not settings.TELEGRAM_BOT_TOKEN or not settings.TELEGRAM_WEBHOOK_SECRET:
        return HttpResponseNotFound()
    if request.method != "POST":
        return HttpResponseNotAllowed(["POST"])
    given = request.headers.get("X-Telegram-Bot-Api-Secret-Token", "")
    if not hmac.compare_digest(given.encode(), settings.TELEGRAM_WEBHOOK_SECRET.encode()):
        return HttpResponseForbidden()
    try:
        update = json.loads(request.body)
    except ValueError:
        return HttpResponse(status=400)
    if not isinstance(update, dict):
        return HttpResponse(status=400)
    try:
        handle_update(update, shared_client())
    except TelegramError as error:
        log.warning("Telegram call failed: %s", error)
    except Exception:  # answer 200 anyway: otherwise Telegram resends the same update again and again
        log.exception("Bot update failed")
    return JsonResponse({"ok": True})


class MiniAppSession(APIView):
    """POST {"init_data": "<Telegram.WebApp.initData>"} -> {"language": "uz" | "ru", "tenant": bool}.

    Called by the site (through its own /api/miniapp route) when it runs inside Telegram. The answer is used
    only to open the site in the language the person chose in the bot and to show a tenant the link to their
    cabinet (the cabinet itself checks the data again on every call: bot/cabinet.py). Nothing new is stored.
    """

    authentication_classes = []
    # Calls come from the Next.js server (one address for every visitor), which limits each visitor itself
    # (frontend/app/api/miniapp/route.ts). This is only a ceiling against floods, like /api/events.
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "miniapp"

    @extend_schema(
        request=inline_serializer("MiniAppIn", {"init_data": serializers.CharField(max_length=4096)}),
        responses={
            200: inline_serializer(
                "MiniAppOut",
                {"language": serializers.ChoiceField(choices=["uz", "ru"]), "tenant": serializers.BooleanField()},
            ),
            403: OpenApiResponse(description="initData is not signed by our bot or is too old"),
            404: OpenApiResponse(description="The bot token is not set"),
        },
    )
    def post(self, request):
        if not settings.TELEGRAM_BOT_TOKEN:
            return Response({"error": "bot is off"}, status=404)
        init_data = request.data.get("init_data") if isinstance(request.data, dict) else None
        user = validate_init_data(init_data if isinstance(init_data, str) else "", settings.TELEGRAM_BOT_TOKEN)
        if not user:
            return Response({"error": "invalid init data"}, status=403)
        saved = BotUser.objects.filter(telegram_id=user["id"]).first()
        language = (saved and saved.language) or ("ru" if str(user.get("language_code", "")).startswith("ru") else "uz")
        return Response({"language": language, "tenant": bool(saved and saved.tenant_store_id)})
