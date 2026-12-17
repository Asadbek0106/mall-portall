from django.core.validators import RegexValidator

# Stored without "@"; the frontend builds https://t.me/<username>.
# Only a username is accepted, never a full URL, so nobody can put an arbitrary link on the site.
telegram_username = RegexValidator(
    r"^[A-Za-z][A-Za-z0-9_]{4,31}$",
    "Telegram username: 5-32 belgi, harf bilan boshlanadi, faqat harf, raqam va _ (\"@\" siz).",
)

phone_number = RegexValidator(
    r"^\+?[0-9][0-9 ()-]{6,20}$",
    "Telefon raqami: masalan +998 71 123-45-67.",
)

zone_code = RegexValidator(
    r"^([A-Z]|zone)-[0-9]+-[0-9]{2}$",
    "Zona kodi SVG dagi id bilan bir xil bo'lishi kerak: <bino>-<qavat>-<raqam>, masalan B-2-03.",
)
