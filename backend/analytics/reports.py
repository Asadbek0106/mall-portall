"""Numbers for the report page: per day, week or month (TZ 3), plus the TZ 8 KPIs."""
from django.db.models import Count, Q
from django.db.models.functions import TruncDay, TruncMonth, TruncWeek
from django.utils import timezone

from catalog.content import completeness_report
from catalog.models import Store

from .models import Event

PERIODS = {
    "day": (TruncDay, 14, "Kun", "%d.%m.%Y"),
    "week": (TruncWeek, 12, "Hafta", "%d.%m.%Y dan"),
    "month": (TruncMonth, 12, "Oy", "%m.%Y"),
}


def start_of(period, now):
    """The first moment of the oldest bucket shown: the last 14 days, 12 weeks or 12 months."""
    _, count, _, _ = PERIODS[period]
    today = timezone.localtime(now).replace(hour=0, minute=0, second=0, microsecond=0)
    if period == "day":
        return today - timezone.timedelta(days=count - 1)
    if period == "week":
        return today - timezone.timedelta(days=today.weekday() + 7 * (count - 1))
    month, year = today.month - (count - 1), today.year
    while month < 1:
        month, year = month + 12, year - 1
    return today.replace(year=year, month=month, day=1)


def percent(part, whole):
    return round(100 * part / whole) if whole else None


COUNTS = {
    "searches": Count("id", filter=Q(kind=Event.SEARCH)),
    "found": Count("id", filter=Q(kind=Event.SEARCH, results__gt=0)),
    "views": Count("id", filter=Q(kind=Event.STORE_VIEW)),
    "contacts": Count("id", filter=Q(kind=Event.CONTACT_CLICK)),
    "promos": Count("id", filter=Q(kind=Event.PROMO_VIEW)),
    "pages": Count("id", filter=Q(kind=Event.PAGE_VIEW)),
}


def with_kpis(row):
    row["found_pct"] = percent(row["found"], row["searches"])  # share of successful searches (TZ 8)
    row["view_per_search"] = percent(row["views"], row["searches"])  # search -> card (TZ 10 KPI)
    row["contact_per_view"] = percent(row["contacts"], row["views"])  # card -> contact (TZ 10 KPI)
    return row


def build_report(period="week", channel="", now=None):
    now = now or timezone.now()
    if period not in PERIODS:
        period = "week"
    trunc, _, label, fmt = PERIODS[period]
    since = start_of(period, now)
    events = Event.objects.filter(created_at__gte=since)
    if channel:
        events = events.filter(channel=channel)
    rows = [
        with_kpis({**row, "label": timezone.localtime(row["bucket"]).strftime(fmt)})
        for row in events.annotate(bucket=trunc("created_at")).values("bucket").annotate(**COUNTS).order_by("-bucket")
    ]
    total = with_kpis(events.aggregate(**COUNTS))
    searches = events.filter(kind=Event.SEARCH).exclude(query="")
    stores = (
        events.filter(store__isnull=False)
        .values("store__name", "store__slug")
        .annotate(views=COUNTS["views"], contacts=COUNTS["contacts"])
        .order_by("-views", "-contacts")[:10]
    )
    published = Store.objects.published().select_related("zone__floor").prefetch_related("categories")
    content_pct, gaps = completeness_report(published)
    return {
        "period": period,
        "period_label": label,
        "since": since,
        "channel": channel,
        "rows": rows,
        "total": total,
        "top_queries": list(searches.values("query").annotate(n=Count("id")).order_by("-n", "query")[:10]),
        "not_found": list(searches.filter(results=0).values("query").annotate(n=Count("id")).order_by("-n", "query")[:10]),
        "top_stores": [{**s, "contact_per_view": percent(s["contacts"], s["views"])} for s in stores],
        "content_pct": content_pct,
        "content_gaps": [(store.name, ", ".join(missing)) for store, missing in gaps],
    }
