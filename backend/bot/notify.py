"""Tells a tenant in Telegram what staff decided about their request (developer, 2026-12-22).

Called from review.approve/reject, so the staff panel and Django /admin/ behave the same. The message leaves only
after the decision is saved, from a background thread: a slow or failing Telegram neither delays staff nor undoes the
decision. A message that could not be sent is logged and not retried; the result stays in the tenant's request list.
"""
import html
import logging
from concurrent.futures import ThreadPoolExecutor

from django.conf import settings
from django.db import transaction

from .telegram import BotClient, TelegramError
from .texts import KIND, t

log = logging.getLogger(__name__)
# One thread per process: messages keep their order and share one connection (its first handshake may take seconds).
# Not the webhook's client: a stuck message here must not hold up the bot's answers.
_sender = ThreadPoolExecutor(max_workers=1, thread_name_prefix="tenant-notify")
_client = None


def request_subject(submission, lang):
    """The product or promotion a request is about; empty for contacts (the kind already says it)."""
    data = submission.payload or {}
    name = data.get("name") or data.get("title")
    if not name and submission.product:
        name = submission.product.name
    if not name and submission.promotion:
        promo = submission.promotion
        name = getattr(promo, f"title_{lang}", "") or promo.title_uz or promo.title_ru
    return name or ""


def decision_text(submission, lang):
    def esc(value):
        return html.escape(str(value), quote=False)

    approved = submission.status == submission.APPROVED
    subject = request_subject(submission, lang)
    lines = [
        t(lang, "t_decided_yes" if approved else "t_decided_no"),
        KIND[lang][submission.kind] + (f": {esc(subject)}" if subject else ""),
    ]
    if not approved and submission.review_note:
        lines.append(t(lang, "t_decided_reason", reason=esc(submission.review_note)))
    return "\n".join(lines)


def notify_decision(submission):
    """To the Telegram account that sent the request, while it is still linked to that store."""
    user = submission.sender
    if not settings.TELEGRAM_BOT_TOKEN or user is None or user.tenant_store_id != submission.store_id:
        return
    chat_id, text = user.telegram_id, decision_text(submission, user.language or "uz")
    # Everything from the database is read by now: the thread never opens a database connection.
    transaction.on_commit(lambda: _sender.submit(_send, submission.pk, chat_id, text), robust=True)


def _send(submission_id, chat_id, text):
    global _client
    try:
        if _client is None or _client.token != settings.TELEGRAM_BOT_TOKEN:
            _client = BotClient()
        _client.call("sendMessage", chat_id=chat_id, text=text, parse_mode="HTML", disable_web_page_preview=True)
    except TelegramError as error:  # e.g. the tenant blocked the bot
        log.warning("Tenant was not told about request %s: %s", submission_id, error)
    except Exception:
        log.exception("Tenant was not told about request %s", submission_id)
