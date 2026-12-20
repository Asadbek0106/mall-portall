"""Limit admin login attempts per IP address (password guessing protection).

Covers the Django admin login page and the staff panel's password and two-factor steps
(settings.PANEL_RATE_LIMITED_POSTS). Neither has a limit of its own. Every POST to the login page counts (success or not):
after ADMIN_LOGIN_MAX_ATTEMPTS in ADMIN_LOGIN_WINDOW seconds the IP gets HTTP 429 until the window ends.
Counts live in Django's cache (a database table shared by all workers; see docs/decisions.md).
"""
from django.conf import settings
from django.core.cache import cache
from django.http import HttpResponse


def client_ip(request):
    """REMOTE_ADDR, or the address the last trusted proxy saw (NUM_PROXIES, same rule as DRF throttling)."""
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
            cache.add(key, 0, timeout=window)  # starts the window only on the first attempt
            try:
                attempts = cache.incr(key)
            except ValueError:  # expired between add and incr
                cache.set(key, 1, timeout=window)
                attempts = 1
            if attempts > settings.ADMIN_LOGIN_MAX_ATTEMPTS:
                response = HttpResponse(
                    "Too many login attempts. Try again later. / Juda ko'p urinish, keyinroq qayta urinib ko'ring.",
                    status=429,
                    content_type="text/plain; charset=utf-8",
                )
                response["Retry-After"] = str(window)
                return response
        return self.get_response(request)
