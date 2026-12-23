"""Limit admin login attempts per IP address (password guessing protection).

Covers the Django admin login page and the staff panel's password and two-factor steps
(settings.PANEL_RATE_LIMITED_POSTS). Neither has a limit of its own. Every POST to the login page counts (success or not):
after ADMIN_LOGIN_MAX_ATTEMPTS in ADMIN_LOGIN_WINDOW seconds the IP gets HTTP 429 until the oldest try is that old.
Counts live in Django's cache (a database table shared by all workers; see docs/decisions.md).
"""
import hmac
from ipaddress import ip_address, ip_network

from django.conf import settings
from django.core.cache import cache
from django.http import HttpResponse


def as_visitor(address):
    """The address to count by, or None when the text is not an address.

    One home or phone gets a whole IPv6 /64, so a new address from it is not a new visitor.
    """
    try:
        parsed = ip_address(address.strip())
    except ValueError:
        return None
    parsed = getattr(parsed, "ipv4_mapped", None) or parsed  # ::ffff:203.0.113.7 is 203.0.113.7
    return str(parsed if parsed.version == 4 else ip_network(f"{parsed}/64", strict=False))


def from_panel(request):
    """True when our own panel server sent the request: only then is its X-Panel-Client-IP believed."""
    secret = settings.PANEL_PROXY_SECRET
    given = request.META.get("HTTP_X_PANEL_PROXY_SECRET", "")
    return bool(secret) and hmac.compare_digest(given.encode(), secret.encode())


def client_ip(request):
    """The visitor's address, for every rate limit (DRF throttles use it too: config/throttling.py).

    First the address our panel server vouches for (PANEL_PROXY_SECRET), then the header the host's own edge writes (CLIENT_IP_HEADER, X-Real-IP on Railway); without it REMOTE_ADDR,
    or the address the last trusted proxy saw (NUM_PROXIES).
    """
    names = ["HTTP_X_PANEL_CLIENT_IP"] if from_panel(request) else []
    if settings.CLIENT_IP_HEADER:
        names.append("HTTP_" + settings.CLIENT_IP_HEADER.upper().replace("-", "_"))
    for name in names:
        visitor = as_visitor(request.META.get(name, ""))
        if visitor:
            return visitor
    num_proxies = settings.REST_FRAMEWORK.get("NUM_PROXIES") or 0
    forwarded = request.META.get("HTTP_X_FORWARDED_FOR")
    if num_proxies and forwarded:
        addrs = [a.strip() for a in forwarded.split(",") if a.strip()]
        if addrs:
            return addrs[-min(num_proxies, len(addrs))]
    return request.META.get("REMOTE_ADDR", "unknown")


class AdminLoginRateLimitMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        bucket = "admin-login" if request.path == settings.ADMIN_LOGIN_PATH else settings.PANEL_RATE_LIMITED_POSTS.get(request.path)
        if request.method == "POST" and bucket:
            key = f"{bucket}:{client_ip(request)}"
            window = settings.ADMIN_LOGIN_WINDOW
            # Each attempt takes one free slot for the whole window. Not cache.incr(): it resets the timeout to the
            # cache's default (5 minutes), and two requests at once could be counted as one. add() is one INSERT.
            slots = range(settings.ADMIN_LOGIN_MAX_ATTEMPTS)
            if not any(cache.add(f"{key}:{slot}", 1, timeout=window) for slot in slots):
                response = HttpResponse(
                    "Too many login attempts. Try again later. / Juda ko'p urinish, keyinroq qayta urinib ko'ring.",
                    status=429,
                    content_type="text/plain; charset=utf-8",
                )
                response["Retry-After"] = str(window)
                return response
        return self.get_response(request)
