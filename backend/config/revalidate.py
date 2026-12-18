"""Tell the Next.js frontend to rebuild its pages after an admin changes public content.

Without this, the site shows a change within 60 s (ISR). With it, the change shows on the next visit.
Failures are only logged: saving in the admin must never break because the frontend is down.
"""
import logging
import urllib.error
import urllib.request

from django.conf import settings
from django.db import connection, transaction
from django.db.models.signals import post_delete, post_save

logger = logging.getLogger(__name__)


def send_revalidate():
    url = settings.FRONTEND_REVALIDATE_URL
    secret = settings.REVALIDATE_SECRET
    if not url or not secret:
        return
    request = urllib.request.Request(url, data=b"{}", method="POST", headers={
        "x-revalidate-secret": secret,
        "content-type": "application/json",
    })
    try:
        with urllib.request.urlopen(request, timeout=3) as response:
            logger.info("Frontend revalidated: HTTP %s", response.status)
    except (urllib.error.URLError, TimeoutError, OSError) as exc:
        logger.warning("Frontend revalidation failed: %s", exc)


def schedule_revalidate(sender, **kwargs):
    """One call per transaction: an admin save with inlines, or seed_demo, touches many rows.

    The duplicate check looks at Django's own list of pending on-commit callbacks. That list is emptied on
    rollback, so a failed save can never block later revalidations (a thread-local flag would stay stuck).
    """
    if kwargs.get("raw") or not settings.FRONTEND_REVALIDATE_URL:
        return
    if any(entry[1] is send_revalidate for entry in connection.run_on_commit):
        return
    transaction.on_commit(send_revalidate)


def connect_signals():
    from catalog.models import Category, Floor, Store, StorePhoto, Zone
    from mallinfo.models import HomeBanner, MallInfo
    from promotions.models import Promotion

    for model in (Store, StorePhoto, Category, Floor, Zone, Promotion, MallInfo, HomeBanner):
        post_save.connect(schedule_revalidate, sender=model, dispatch_uid=f"revalidate-save-{model.__name__}")
        post_delete.connect(schedule_revalidate, sender=model, dispatch_uid=f"revalidate-delete-{model.__name__}")
