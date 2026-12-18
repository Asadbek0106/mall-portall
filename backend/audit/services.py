"""audit.record(): the only way an AuditEntry is written (docs/ARCHITECTURE.md §3.2 "Audit qanday yoziladi")."""
from datetime import date, datetime
from decimal import Decimal

from django.db import models
from modeltranslation.translator import NotRegistered, translator

from .models import AuditEntry

# Never written to the log, whatever the model.
SECRET_FIELDS = {"password", "key", "token", "bin_key"}
# Timestamps change on every save; logging them would hide the real change.
NOISE_FIELDS = {"created_at", "updated_at", "last_login", "date_joined"}


def plain(value):
    if isinstance(value, (datetime, date)):
        return value.isoformat()
    if isinstance(value, Decimal):
        return str(value)
    if isinstance(value, models.Model):
        return value.pk
    if hasattr(value, "name") and hasattr(value, "storage"):  # FieldFile
        return value.name or None
    return value


def translated_base_fields(model):
    """`name` of a model with name_uz / name_ru: the base column only repeats one language, so it is skipped."""
    try:
        return set(translator.get_options_for_model(model).all_fields)
    except NotRegistered:
        return set()


def snapshot(obj, fields=None):
    """The object's own values as JSON-safe data: FK -> id, many-to-many -> sorted id list, file -> name."""
    data = {}
    skip = translated_base_fields(type(obj))
    for field in obj._meta.get_fields():
        if field.name in skip:
            continue
        if field.auto_created or not getattr(field, "concrete", False) and not field.many_to_many:
            continue
        name = field.name
        if name in SECRET_FIELDS or name in NOISE_FIELDS or (fields and name not in fields):
            continue
        if field.many_to_many:
            data[name] = sorted(obj.pk and getattr(obj, name).values_list("pk", flat=True) or [])
        elif field.is_relation:
            data[name] = getattr(obj, field.attname)
        else:
            data[name] = plain(getattr(obj, name))
    return data


def diff(before, after):
    before, after = before or {}, after or {}
    return {k: [before.get(k), after.get(k)] for k in sorted(set(before) | set(after)) if before.get(k) != after.get(k)}


def record(user, action, obj=None, before=None, after=None, *, changes=None, object_type="", object_id="", object_repr=""):
    """Write one entry. An update that changed nothing is not logged."""
    changes = diff(before, after) if changes is None else changes
    if action == AuditEntry.UPDATE and not changes:
        return None
    if obj is not None:
        object_type = object_type or obj._meta.label_lower
        object_id = object_id or str(obj.pk)
        object_repr = object_repr or str(obj)[:200]
    return AuditEntry.objects.create(
        user=user if getattr(user, "pk", None) else None,
        username=getattr(user, "username", "") or "",
        action=action,
        object_type=object_type,
        object_id=str(object_id or ""),
        object_repr=object_repr[:200],
        changes=changes,
    )
