"""Admin approval of tenant submissions (TZ 5: the admin approves or rejects, the history is kept)."""
from datetime import date, datetime, timedelta

from django.utils.dateparse import parse_datetime

from django.db import transaction
from django.utils import timezone

from catalog.models import Product
from promotions.models import Promotion

from .models import Submission
from .notify import notify_decision

# Days a tenant may send. Beyond them approving fails (9999-12-31 plus a day does not exist).
FIRST_DAY, LAST_DAY = date(2000, 1, 1), date(2100, 12, 31)

OTHER = {"uz": "ru", "ru": "uz"}


def to_dt(text, end=False):
    """'20.12.2026' -> start of that day in Tashkent; an end date includes the whole day."""
    day = datetime.strptime(text, "%d.%m.%Y")
    if end:
        day += timedelta(days=1)
    return timezone.make_aware(day)


def set_text(obj, field, lang, value):
    """The tenant writes in one language. Fill that one; fill the other only while it is empty, so the
    site never shows a blank title. The admin can translate it later."""
    setattr(obj, f"{field}_{lang}", value)
    other = OTHER.get(lang, "ru")
    if not getattr(obj, f"{field}_{other}", ""):
        setattr(obj, f"{field}_{other}", value)


def when(data, key, end=False):
    """The bot sends a day ('start'/'end', dd.mm.yyyy); the old admin cabinet sent an exact time ('starts_at'/'ends_at')."""
    exact = data.get("starts_at" if key == "start" else "ends_at")
    return parse_datetime(exact) if exact else to_dt(data[key], end=end)


def has_when(data, key):
    return key in data or ("starts_at" if key == "start" else "ends_at") in data


def set_other_language(promo, data):
    """The cabinet may send the Russian texts too ({"ru": {"title": ..., "conditions": ...}})."""
    for lang in ("uz", "ru"):
        for field, value in (data.get(lang) or {}).items():
            if field in ("title", "conditions"):  # an empty text too: the tenant cleared it
                setattr(promo, f"{field}_{lang}", value)


STORE_FIELDS = ("phone", "telegram", "working_hours_uz", "working_hours_ru")


class ReviewError(Exception):
    pass


def day_text(moment, end=False):
    """The bot's dd.mm.yyyy for a stored time; an end time is the start of the next day (to_dt), so step back."""
    local = timezone.localtime(moment - timedelta(microseconds=1) if end else moment)
    return local.strftime("%d.%m.%Y")


def current_values(submission):
    """Today's values of everything the submission would change, with the same keys as its payload.
    Saved into Submission.before when it is sent; for older rows the panel calls it at reading time."""
    data, kind = submission.payload or {}, submission.kind
    if kind == Submission.PRODUCT_PRICE:
        return {"price": data.get("old")}  # the new price is already applied (PRD U9); the old one is in the payload
    if kind == Submission.PRODUCT_STOCK:
        return {"in_stock": submission.product.in_stock} if submission.product else {}
    if kind == Submission.STORE_INFO:
        return {field: getattr(submission.store, field) for field in STORE_FIELDS if field in data}
    if kind == Submission.PROMO_EDIT and submission.promotion:
        promo, lang = submission.promotion, data.get("lang", "uz")
        values = {field: getattr(promo, f"{field}_{lang}") for field in ("title", "conditions") if field in data}
        if "start" in data:
            values["start"] = day_text(promo.starts_at)
        if "end" in data:
            values["end"] = day_text(promo.ends_at, end=True)
        if "starts_at" in data:
            values["starts_at"] = promo.starts_at.isoformat()
        if "ends_at" in data:
            values["ends_at"] = promo.ends_at.isoformat()
        for other in ("uz", "ru"):
            if isinstance(data.get(other), dict):
                values[other] = {f: getattr(promo, f"{f}_{other}") for f in data[other] if f in ("title", "conditions")}
        return values
    return {}  # a new product or promotion: nothing existed before


def compare(submission):
    """Rows for the moderation screen: [{"field", "old", "new"}], old from the saved snapshot (or today's values)."""
    data = submission.payload or {}
    before = submission.before if submission.before is not None else current_values(submission)
    if submission.kind == Submission.PRODUCT_PRICE:
        return [{"field": "price", "old": data.get("old"), "new": data.get("new")}]
    rows = []
    for key, new in data.items():
        if key == "lang":
            continue
        if isinstance(new, dict):
            for field, value in new.items():
                rows.append({"field": f"{field}_{key}", "old": (before.get(key) or {}).get(field), "new": value})
        else:
            rows.append({"field": key, "old": before.get(key), "new": new})
    return rows


@transaction.atomic
def approve(submission, admin_user):
    if submission.status != Submission.PENDING:
        raise ReviewError("Only a pending submission can be approved.")
    data = submission.payload
    if submission.kind == Submission.PRODUCT_NEW:
        submission.product = Product.objects.create(
            store=submission.store,
            name=data["name"],
            price=data.get("price"),
            in_stock=data.get("in_stock", True),
            is_published=True,
        )
    elif submission.kind == Submission.PRODUCT_STOCK:
        if not submission.product:
            raise ReviewError("The product was deleted.")
        submission.product.in_stock = bool(data["in_stock"])
        submission.product.save(update_fields=["in_stock", "updated_at"])
    elif submission.kind == Submission.PROMO_NEW:
        promo = Promotion(
            store=submission.store, starts_at=when(data, "start"), ends_at=when(data, "end", end=True), is_published=True
        )
        set_other_language(promo, data)
        set_text(promo, "title", data.get("lang", "uz"), data["title"])
        set_text(promo, "conditions", data.get("lang", "uz"), data["conditions"])
        promo.full_clean()
        promo.save()
        submission.promotion = promo
    elif submission.kind == Submission.PROMO_EDIT:
        promo = submission.promotion
        if not promo:
            raise ReviewError("The promotion was deleted.")
        lang = data.get("lang", "uz")
        for field in ("title", "conditions"):
            if field in data:
                setattr(promo, f"{field}_{lang}", data[field])
        set_other_language(promo, data)
        if has_when(data, "start"):
            promo.starts_at = when(data, "start")
        if has_when(data, "end"):
            promo.ends_at = when(data, "end", end=True)
        promo.full_clean()
        promo.save()
    elif submission.kind == Submission.STORE_INFO:
        store = submission.store
        for field in STORE_FIELDS:
            if field in data:
                setattr(store, field, data[field])
        store.full_clean()
        store.save()
    else:
        raise ReviewError("This change needs no approval.")
    submission.status = Submission.APPROVED
    submission.reviewed_by = admin_user
    submission.reviewed_at = timezone.now()
    submission.save()
    notify_decision(submission)


def reject(submission, admin_user, note=""):
    if submission.status != Submission.PENDING:
        raise ReviewError("Only a pending submission can be rejected.")
    submission.status = Submission.REJECTED
    submission.reviewed_by = admin_user
    submission.reviewed_at = timezone.now()
    submission.review_note = note[:200]
    submission.save()
    notify_decision(submission)
