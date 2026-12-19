"""API answers for a database that cannot be reached.

Without this, a stopped or unreachable PostgreSQL gives an HTML 500 page, and the staff panel could only say
"something went wrong" (or, on the login page, mistake it for a wrong password). Now every /api/ request that
fails on the database gets JSON with a code the panel turns into a uz/ru message (admin/lib/authErrors.ts).
"""
import logging

from django.db import DatabaseError
from django.http import JsonResponse

logger = logging.getLogger(__name__)


class ApiDatabaseErrorMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        return self.get_response(request)

    def process_exception(self, request, exception):
        if not request.path.startswith("/api/") or not isinstance(exception, DatabaseError):
            return None  # everything else keeps Django's normal handling
        logger.exception("Database error on %s", request.path)
        return JsonResponse(
            {"code": "database_unavailable", "detail": "Maʼlumotlar bazasiga ulanib boʻlmadi. Keyinroq urinib koʻring."},
            status=503,
        )
