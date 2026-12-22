"""Sessions that background requests do not keep alive.

SESSION_SAVE_EVERY_REQUEST moves the end of a session 8 hours forward on every request (docs/PRD.md §16 A7: a session
ends after 8 hours without activity). The staff panel asks for new requests every half minute by itself; if that
counted as activity, an unattended open panel would stay logged in forever.
"""
from django.contrib.sessions.middleware import SessionMiddleware
from django.utils.cache import patch_vary_headers

BACKGROUND_PATHS = {"/api/admin/notifications"}


class ActivitySessionMiddleware(SessionMiddleware):
    def process_response(self, request, response):
        if request.path in BACKGROUND_PATHS and not request.session.modified:
            patch_vary_headers(response, ("Cookie",))
            return response
        return super().process_response(request, response)
