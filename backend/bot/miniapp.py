"""Telegram Mini App: check that the data the app received really came from Telegram (TZ 6:
"Mini App uchun ... Telegram ichida avtorizatsiyani serverda tekshirish").

Algorithm from https://core.telegram.org/bots/webapps ("Validating data received via the Mini App"):
secret_key = HMAC-SHA256(key="WebAppData", msg=bot_token); data_check_string = every received field except
`hash`, sorted by key, as key=value lines joined by "\\n"; the received `hash` must equal
hex(HMAC-SHA256(key=secret_key, msg=data_check_string)). auth_date is checked too, so old data cannot be replayed.
"""
import hashlib
import hmac
import json
import time
from urllib.parse import parse_qsl

MAX_AGE_SECONDS = 24 * 60 * 60  # ASSUMPTION: a Mini App session older than a day must be reopened


def check_string(fields):
    return "\n".join(f"{key}={fields[key]}" for key in sorted(fields))


def sign(fields, token):
    secret = hmac.new(b"WebAppData", token.encode(), hashlib.sha256).digest()
    return hmac.new(secret, check_string(fields).encode(), hashlib.sha256).hexdigest()


def validate_init_data(init_data, token, now=None, max_age=MAX_AGE_SECONDS):
    """The Telegram user (dict) when init_data is genuine and fresh, otherwise None."""
    if not init_data or not token or len(init_data) > 4096:
        return None
    try:
        fields = dict(parse_qsl(init_data, keep_blank_values=True, strict_parsing=True))
    except ValueError:
        return None
    received = fields.pop("hash", "")
    if not received or not hmac.compare_digest(sign(fields, token).encode(), received.encode()):
        return None
    try:
        auth_date = int(fields.get("auth_date", "0"))
        user = json.loads(fields.get("user", "{}"))
    except ValueError:
        return None
    if (now or time.time()) - auth_date > max_age or not isinstance(user, dict) or not user.get("id"):
        return None
    return user
