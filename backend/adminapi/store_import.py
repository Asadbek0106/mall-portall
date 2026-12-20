"""Store import from CSV or Excel (TZ 8 "CSV/Excel import"; gap review 2026-12-18 #6).

Two steps, same file both times: check (nothing is saved, every row says what would happen) and apply (all rows
in one transaction, each change in the audit log). One bad row means nothing is saved, so a half-imported list
can never reach the site.

Rules:
- The first row names the columns (COLUMNS below; order is free, unknown names are refused).
- `slug` finds the store: an existing slug is updated, a new one is created (then `name` is required).
- An empty cell leaves that field as it is, so a file may carry only the columns that change.
- `categories`: category slugs separated by "," or ";". `zone`: a zone code such as B-2-03.
- `is_published`: 1/0, yes/no, ha/yoʻq, да/нет, true/false. New stores are hidden unless it says otherwise.
"""
import csv
import io
import re
import zipfile

from defusedxml import ElementTree as ET

from django.db import transaction
from rest_framework import serializers

from audit.models import AuditEntry
from audit.services import record, snapshot
from catalog.models import Category, Store, Zone

from . import serializers as s

COLUMNS = [
    "slug", "name", "categories", "zone", "phone", "telegram",
    "working_hours_uz", "working_hours_ru", "product_types_uz", "product_types_ru",
    "description_uz", "description_ru", "is_published",
]
MAX_BYTES = 2 * 1024 * 1024
MAX_UNZIPPED = 20 * 1024 * 1024
MAX_ROWS = 1000
# A cell reference like ZZZZZZZZ1 would otherwise make a row list of billions of items.
MAX_COLUMNS = 50
TRUE = {"1", "yes", "true", "ha", "да"}
FALSE = {"0", "no", "false", "yoʻq", "yo'q", "yoq", "нет"}


class FileProblem(Exception):
    """The file as a whole cannot be read (shown above the table)."""


def read_rows(upload):
    """[(sheet row number, {column: text})], empty rows skipped."""
    if upload is None:
        raise FileProblem("file_required")
    if upload.size > MAX_BYTES:
        raise FileProblem("too_large")
    name = upload.name.lower()
    if name.endswith(".xlsx"):
        table = _xlsx(upload)
    elif name.endswith(".csv"):
        table = _csv(upload)
    else:
        raise FileProblem("bad_type")
    if not table:
        raise FileProblem("empty")
    header = [str(h or "").strip().lower() for h in table[0]]
    unknown = [h for h in header if h and h not in COLUMNS]
    if unknown:
        raise FileProblem("unknown_columns:" + ", ".join(unknown))
    if "slug" not in header:
        raise FileProblem("slug_column_required")
    if len(set(h for h in header if h)) != len([h for h in header if h]):
        raise FileProblem("duplicate_columns")
    rows = []
    for number, cells in enumerate(table[1:], start=2):
        values = {h: _text(cells[i] if i < len(cells) else "") for i, h in enumerate(header) if h}
        if any(values.values()):
            rows.append((number, values))
    if len(rows) > MAX_ROWS:
        raise FileProblem("too_many_rows")
    return rows


def _text(value):
    if value is None:
        return ""
    if isinstance(value, float) and value.is_integer():
        value = int(value)  # Excel keeps 998901234567 as a number
    return str(value).strip()


def _csv(upload):
    raw = upload.read()
    try:
        text = raw.decode("utf-8-sig")
    except UnicodeDecodeError as exc:
        raise FileProblem("not_utf8") from exc
    first = text.split("\n", 1)[0]
    delimiter = ";" if first.count(";") > first.count(",") else ","  # Excel in uz/ru locales saves with ";"
    return [row for row in csv.reader(io.StringIO(text), delimiter=delimiter)]


def _xlsx(upload):
    """The first sheet of an .xlsx as rows of text. An .xlsx is a zip of XML files, read here with the standard
    zipfile module and defusedxml (no new dependency; defusedxml refuses XML bombs and external entities)."""
    try:
        book = zipfile.ZipFile(upload)
        if sum(info.file_size for info in book.infolist()) > MAX_UNZIPPED:  # a zip bomb unpacks to gigabytes
            raise FileProblem("too_large")
        strings = []
        if "xl/sharedStrings.xml" in book.namelist():
            for si in _children(ET.fromstring(book.read("xl/sharedStrings.xml")), "si"):
                strings.append("".join(t.text or "" for t in si.iter() if _local(t.tag) == "t"))
        table = []
        for row in _children(ET.fromstring(book.read(_first_sheet(book))).find("{*}sheetData"), "row"):
            cells = {}
            for c in _children(row, "c"):
                kind, ref = c.get("t", "n"), c.get("r", "")
                v = next((x.text or "" for x in c if _local(x.tag) == "v"), "")
                if kind == "s":
                    value = strings[int(v)] if v.isdigit() and int(v) < len(strings) else ""
                elif kind == "inlineStr":
                    value = "".join(t.text or "" for t in c.iter() if _local(t.tag) == "t")
                elif kind == "n" and v:
                    number = float(v)
                    value = str(int(number)) if number.is_integer() else v  # 9.98901234567E+11 -> 998901234567
                else:
                    value = v
                column = _column(ref) if ref else len(cells)
                if column >= MAX_COLUMNS:
                    raise FileProblem("too_many_columns")
                cells[column] = value
            table.append([cells.get(i, "") for i in range(max(cells) + 1)] if cells else [])
        return table
    except FileProblem:
        raise
    except Exception as exc:  # noqa: BLE001 - any broken file is the same answer to the user
        raise FileProblem("bad_excel") from exc


def _local(tag):
    return tag.rsplit("}", 1)[-1]


def _children(node, name):
    return [] if node is None else [x for x in node if _local(x.tag) == name]


def _column(ref):
    """'C12' -> 2"""
    n = 0
    for ch in ref:
        if not ch.isalpha():
            break
        n = n * 26 + ord(ch.upper()) - 64
    return n - 1


def _first_sheet(book):
    """Path of the first sheet in the workbook's order (not always sheet1.xml)."""
    workbook = ET.fromstring(book.read("xl/workbook.xml"))
    sheets = workbook.find("{*}sheets")
    first = _children(sheets, "sheet")[0]
    rel_id = next(v for k, v in first.attrib.items() if _local(k) == "id")
    rels = ET.fromstring(book.read("xl/_rels/workbook.xml.rels"))
    target = next(r.get("Target") for r in rels if r.get("Id") == rel_id)
    return target.lstrip("/") if target.startswith("/") else "xl/" + target


def _data(values, errors):
    """Row text -> StoreSerializer data, only the cells that are filled in."""
    data = {k: v for k, v in values.items() if v and k not in ("categories", "zone", "is_published")}
    if values.get("categories"):
        slugs = [p.strip() for p in re.split(r"[;,]", values["categories"]) if p.strip()]
        found = dict(Category.objects.filter(slug__in=slugs).values_list("slug", "pk"))
        missing = [x for x in slugs if x not in found]
        if missing:
            errors["categories"] = "unknown:" + ", ".join(missing)
        data["categories"] = [found[x] for x in slugs if x in found]
    if values.get("zone"):
        zone = Zone.objects.filter(code=values["zone"]).first()
        if zone is None:
            errors["zone"] = "unknown:" + values["zone"]
        else:
            data["zone"] = zone.pk
    if values.get("is_published"):
        flag = values["is_published"].lower()
        if flag in TRUE:
            data["is_published"] = True
        elif flag in FALSE:
            data["is_published"] = False
        else:
            errors["is_published"] = "bad_flag"
    return data


def _messages(detail):
    return {field: " ".join(str(m) for m in (msgs if isinstance(msgs, list) else [msgs])) for field, msgs in detail.items()}


def check(rows):
    """One result per row; `serializer` is kept for apply() and dropped from the answer."""
    results, slugs, zones = [], {}, {}
    existing = {st.slug: st for st in Store.objects.filter(slug__in=[v.get("slug", "") for _, v in rows])}
    for number, values in rows:
        errors = {}
        slug = values.get("slug", "")
        if not slug:
            errors["slug"] = "required"
        elif slug in slugs:
            errors["slug"] = f"repeated:{slugs[slug]}"
        slugs.setdefault(slug, number)
        if values.get("zone"):
            if values["zone"] in zones:
                errors["zone"] = f"repeated:{zones[values['zone']]}"
            zones.setdefault(values["zone"], number)
        store = existing.get(slug)
        data = _data(values, errors)
        serializer = None
        if not errors:
            serializer = s.StoreSerializer(store, data=data, partial=store is not None)
            if not serializer.is_valid():
                errors.update(_messages(serializer.errors))
        changes = []
        if store is not None and not errors:
            before = snapshot(store)
            for key, value in serializer.validated_data.items():
                new = sorted(c.pk for c in value) if key == "categories" else getattr(value, "pk", value)
                if before.get(key) != new:  # snapshot: FK -> id, many-to-many -> sorted ids
                    changes.append(key)
        action = "create" if store is None else ("update" if changes else "unchanged")
        results.append({
            "row": number, "slug": slug, "name": values.get("name") or (store.name if store else ""),
            "action": action, "changes": changes if store is not None else sorted(data), "errors": errors,
            "serializer": serializer,
        })
    return results


@transaction.atomic
def apply(results, user):
    created = updated = 0
    for r in results:
        if r["action"] == "unchanged":
            continue
        serializer = r["serializer"]
        if r["action"] == "create":
            obj = serializer.save()
            record(user, AuditEntry.CREATE, obj, None, snapshot(obj))
            created += 1
        else:
            before = snapshot(serializer.instance)
            obj = serializer.save()
            record(user, AuditEntry.UPDATE, obj, before, snapshot(obj))
            updated += 1
    return created, updated


class ImportIn(serializers.Serializer):
    file = serializers.FileField()
    apply = serializers.BooleanField(required=False, default=False)
