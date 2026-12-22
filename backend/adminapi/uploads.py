"""Cleaning uploaded files before they are saved (docs/ARCHITECTURE.md §3.2 "Fayl yuklash xavfsizligi").

Images: opened with Pillow and saved again, so only real JPEG/PNG/WebP pixels are kept (no hidden scripts, no
EXIF with GPS). SVG plans: read without DTD or entities (defusedxml) and rebuilt from an allow-list, so no script,
event handler, link or embedded HTML can reach a visitor's browser.
"""
import io
import re
import uuid
import xml.etree.ElementTree as ET

from defusedxml import DefusedXmlException
from defusedxml.ElementTree import fromstring
from django.core.files.base import ContentFile
from PIL import Image, UnidentifiedImageError
from rest_framework.exceptions import ValidationError

from catalog.validators import zone_code

# 4 MB: uploads reach Django through the panel's Vercel proxy, which drops bodies of about 4.4 MB and more
# (502 ROUTER_EXTERNAL_TARGET_CONNECTION_ERROR, measured 2026-12-22). The panel checks the same limit before sending.
MAX_IMAGE_BYTES = 4 * 1024 * 1024
MAX_IMAGE_PIXELS = 25_000_000  # e.g. 5000 x 5000; bigger files are almost always a mistake (or a decompression bomb)
IMAGE_FORMATS = {"JPEG": "jpg", "PNG": "png", "WEBP": "webp"}
MAX_SVG_BYTES = 1024 * 1024

SVG_NS = "http://www.w3.org/2000/svg"
SVG_ELEMENTS = {
    "svg", "g", "path", "rect", "circle", "ellipse", "line", "polyline", "polygon", "text", "tspan", "title", "desc",
}
SVG_ATTRIBUTES = {
    "id", "class", "x", "y", "width", "height", "rx", "ry", "cx", "cy", "r", "x1", "y1", "x2", "y2", "d", "points",
    "transform", "viewBox", "preserveAspectRatio", "fill", "fill-opacity", "fill-rule", "stroke", "stroke-width",
    "stroke-opacity", "stroke-linecap", "stroke-linejoin", "opacity", "font-size", "font-family", "font-weight",
    "text-anchor", "dominant-baseline", "aria-hidden", "aria-label", "role",
}
DATA_ATTRIBUTE = re.compile(r"^data-[a-z][a-z0-9-]*$")
UNSAFE_VALUE = re.compile(r"url\s*\(|javascript:|expression\s*\(|[<>]", re.IGNORECASE)


def clean_image(upload, prefix):
    if upload is None:
        raise ValidationError({"file": "Fayl tanlanmagan."})
    if upload.size > MAX_IMAGE_BYTES:
        raise ValidationError({"file": "Rasm 4 MB dan katta."})
    try:
        image = Image.open(upload)
        if image.format not in IMAGE_FORMATS:
            raise ValidationError({"file": "Faqat JPG, PNG yoki WebP rasm."})
        if image.width * image.height > MAX_IMAGE_PIXELS:
            raise ValidationError({"file": "Rasm o'lchami juda katta."})
        image.load()
    except (UnidentifiedImageError, OSError, Image.DecompressionBombError):
        raise ValidationError({"file": "Bu fayl rasm emas yoki buzilgan."})
    fmt = image.format
    if fmt == "JPEG" and image.mode not in ("RGB", "L"):
        image = image.convert("RGB")
    out = io.BytesIO()
    image.save(out, format=fmt)  # a fresh file: metadata (EXIF, comments) is not copied
    return ContentFile(out.getvalue(), name=f"{prefix}-{uuid.uuid4().hex[:12]}.{IMAGE_FORMATS[fmt]}")


def local(tag):
    """'{http://www.w3.org/2000/svg}rect' -> 'rect'; anything outside the SVG namespace -> None."""
    if tag.startswith("{"):
        ns, _, name = tag[1:].partition("}")
        return name if ns == SVG_NS else None
    return tag


def rebuild(element):
    name = local(element.tag) if isinstance(element.tag, str) else None
    if name not in SVG_ELEMENTS:
        return None
    clean = ET.Element(f"{{{SVG_NS}}}{name}")
    for attr, value in element.attrib.items():
        if attr.startswith("{"):  # xlink:href, xml:base, other namespaces: dropped
            continue
        if (attr in SVG_ATTRIBUTES or DATA_ATTRIBUTE.match(attr)) and not UNSAFE_VALUE.search(value):
            clean.set(attr, value)
    if name in ("text", "tspan", "title", "desc"):
        clean.text = element.text
    for child in element:
        kept = rebuild(child)
        if kept is not None:
            clean.append(kept)
        if name in ("text", "tspan") and child.tail:
            (kept if kept is not None else clean).tail = child.tail
    return clean


def clean_svg(upload, prefix):
    """Returns (file, shape ids). Raises ValidationError for anything that is not a plain SVG drawing."""
    if upload is None:
        raise ValidationError({"file": "Fayl tanlanmagan."})
    if upload.size > MAX_SVG_BYTES:
        raise ValidationError({"file": "SVG 1 MB dan katta."})
    raw = upload.read()
    try:
        root = fromstring(raw, forbid_dtd=True, forbid_entities=True, forbid_external=True)
    except (DefusedXmlException, ET.ParseError, ValueError):
        raise ValidationError({"file": "Bu fayl toza SVG emas (DTD, entity yoki XML xatosi)."})
    if local(root.tag) != "svg":
        raise ValidationError({"file": "Fayl <svg> bilan boshlanishi kerak."})
    clean = rebuild(root)
    ET.register_namespace("", SVG_NS)
    body = ET.tostring(clean, encoding="unicode")
    ids = [el.get("id") for el in clean.iter() if el.get("id")]
    return ContentFile(body.encode("utf-8"), name=f"{prefix}-{uuid.uuid4().hex[:8]}.svg"), ids


def zone_shapes(ids):
    """Shape ids that look like zone codes (B-2-03), the link between the plan and Zone.code."""
    return sorted(i for i in ids if zone_code.regex.match(i))
