"""DRF's throttles, counting by the same visitor address as the login limit (config/ratelimit.py client_ip)."""
from rest_framework import throttling

from .ratelimit import client_ip


class AnonRateThrottle(throttling.AnonRateThrottle):
    def get_ident(self, request):
        return client_ip(request)


class ScopedRateThrottle(throttling.ScopedRateThrottle):
    def get_ident(self, request):
        return client_ip(request)
