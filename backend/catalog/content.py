"""Content completeness (PRD M5): every published store needs a name, category, floor, map zone and phone."""

REQUIRED = ("name", "category", "floor", "zone", "phone")


def missing_fields(store):
    """Names of the required fields this store lacks, in REQUIRED order."""
    has = {
        "name": bool(store.name.strip()),
        "category": store.categories.exists(),
        "floor": store.zone_id is not None and store.zone.floor_id is not None,
        "zone": store.zone_id is not None,
        "phone": bool(store.phone.strip()),
    }
    return [field for field in REQUIRED if not has[field]]


def completeness_report(stores):
    """(percent complete, [(store, missing fields)]) for the given stores; 100 when there are none."""
    stores = list(stores)
    gaps = [(store, missing) for store in stores if (missing := missing_fields(store))]
    percent = 100 if not stores else round(100 * (len(stores) - len(gaps)) / len(stores))
    return percent, gaps
