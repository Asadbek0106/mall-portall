"""Django settings. Every environment-specific value comes from env variables."""
import os
from pathlib import Path

import dj_database_url

BASE_DIR = Path(__file__).resolve().parent.parent


def env_bool(name, default=False):
    return os.environ.get(name, str(default)).strip().lower() in ("1", "true", "yes")


def env_list(name, default=""):
    return [v.strip() for v in os.environ.get(name, default).split(",") if v.strip()]


# Required: no default, so a missing secret fails loudly instead of running insecurely.
SECRET_KEY = os.environ["SECRET_KEY"]
DEBUG = env_bool("DEBUG", False)
ALLOWED_HOSTS = env_list("ALLOWED_HOSTS", "localhost,127.0.0.1")
CSRF_TRUSTED_ORIGINS = env_list("CSRF_TRUSTED_ORIGINS")
APP_VERSION = os.environ.get("APP_VERSION", "dev")
# Swagger UI and the OpenAPI schema: open to everyone only when asked (default: only in DEBUG).
# Otherwise only staff users logged in through /admin/ can open them.
API_DOCS_PUBLIC = env_bool("API_DOCS_PUBLIC", DEBUG)

INSTALLED_APPS = [
    # modeltranslation must come before django.contrib.admin (its admin classes patch the admin).
    "modeltranslation",
    "accounts.admin_apps.StaffAdminConfig",  # django.contrib.admin with the rules in accounts/admin_site.py
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "rest_framework",
    "drf_spectacular",
    "drf_spectacular_sidecar",  # serves Swagger UI files from our server, no external CDN
    # Two-factor login for the staff panel (TOTP app codes + one-time recovery codes), docs/ARCHITECTURE.md §3.2.
    "django_otp",
    "django_otp.plugins.otp_totp",
    "django_otp.plugins.otp_static",
    "catalog",
    "promotions",
    "mallinfo",
    "bot",
    "analytics",
    "audit",
    "adminapi",
    "accounts",  # last: its post_migrate step needs every other app's permissions (accounts/apps.py)
]

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "config.ratelimit.AdminLoginRateLimitMiddleware",
    # /api/ + database down -> JSON 503 {"code": "database_unavailable"} instead of an HTML 500 (config/errors.py).
    "config.errors.ApiDatabaseErrorMiddleware",
    "whitenoise.middleware.WhiteNoiseMiddleware",
    # Django's own, but the panel's background requests do not keep a session alive (config/sessions.py).
    "config.sessions.ActivitySessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    # After auth: adds request.user.is_verified() (true only after the second factor in this session).
    "django_otp.middleware.OTPMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "config.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ]
        },
    }
]

WSGI_APPLICATION = "config.wsgi.application"

DATABASES = {
    "default": dj_database_url.config(env="DATABASE_URL", conn_max_age=60)
}

AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator"},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]

LANGUAGE_CODE = "uz"
LANGUAGES = [("uz", "O'zbekcha"), ("ru", "Русский")]
TIME_ZONE = "Asia/Tashkent"
USE_I18N = True
# Every translated field gets _uz and _ru columns; uz is the main language and the fallback.
MODELTRANSLATION_DEFAULT_LANGUAGE = "uz"
MODELTRANSLATION_FALLBACK_LANGUAGES = ("uz",)
USE_TZ = True

STATIC_URL = "static/"
STATIC_ROOT = BASE_DIR / "staticfiles"
STORAGES = {
    "default": {"BACKEND": "django.core.files.storage.FileSystemStorage"},
    # The manifest (hashed file names, long caching) exists only after collectstatic, which runs in the
    # production image build. In local development and tests plain storage is used instead.
    "staticfiles": {
        "BACKEND": "django.contrib.staticfiles.storage.StaticFilesStorage"
        if DEBUG
        else "whitenoise.storage.CompressedManifestStaticFilesStorage"
    },
}

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

# Uploaded files (store photos, banners, SVG plans). Locally a folder in the backend volume; for production see
# docs/OPEN_QUESTIONS.md #46 (S3-compatible storage). In DEBUG Django serves them itself (config/urls.py).
MEDIA_URL = "/media/"
MEDIA_ROOT = os.environ.get("MEDIA_ROOT", str(BASE_DIR / "media"))
# Production files live on a Railway volume mounted at MEDIA_ROOT and Django serves them itself (developer's decision
# 2026-12-21: Railway for now, a bigger server later). Fine for one mall's photos; a CDN or object storage when it grows.
SERVE_MEDIA = env_bool("SERVE_MEDIA", DEBUG)

# Sessions end after 8 hours without activity (docs/PRD.md §16 A7): every request moves the end forward.
SESSION_COOKIE_AGE = 8 * 60 * 60
SESSION_SAVE_EVERY_REQUEST = True

# Railway (and most hosts) terminate HTTPS in front of the app.
if not DEBUG:
    SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
    SESSION_COOKIE_SECURE = True
    CSRF_COOKIE_SECURE = True
    # Plain http is sent to https. /health stays reachable over http for the host's internal health check.
    SECURE_SSL_REDIRECT = env_bool("SECURE_SSL_REDIRECT", True)
    SECURE_REDIRECT_EXEMPT = [r"^health$"]
    # HSTS starts at one hour, as Django's docs advise; raise HSTS_SECONDS to 31536000 once the live site works over
    # https (docs/DEPLOY.md). No includeSubDomains: other subdomains of the domain are not ours to promise.
    SECURE_HSTS_SECONDS = int(os.environ.get("HSTS_SECONDS", "3600"))
    # Deliberately off until the domain is known and ours (OPEN_QUESTIONS #15): includeSubDomains and preload would
    # bind every subdomain to https for a long time, which cannot be undone quickly.
    SILENCED_SYSTEM_CHECKS = ["security.W005", "security.W021"]

# The header in which the host's edge puts the visitor's address, replacing whatever the client sent. Railway documents
# X-Real-IP; X-Forwarded-For and the peer address did not identify a visitor there, so no limit ever fired on direct
# API calls (live check 2026-12-23). Trusted only on Railway: elsewhere a client could write the header itself.
CLIENT_IP_HEADER = os.environ.get("CLIENT_IP_HEADER", "X-Real-IP" if "RAILWAY_ENVIRONMENT_NAME" in os.environ else "")

# The staff panel's server (Vercel) passes the visitor's address in X-Panel-Client-IP and proves itself with this secret
# in X-Panel-Proxy-Secret (admin/lib/visitorAddress.ts). Same value on both sides; empty = off, then everyone using the
# panel shares one login limit, because the edge sees Vercel's address.
PANEL_PROXY_SECRET = os.environ.get("PANEL_PROXY_SECRET", "")

REST_FRAMEWORK = {
    "DEFAULT_RENDERER_CLASSES": ["rest_framework.renderers.JSONRenderer"],
    "DEFAULT_PERMISSION_CLASSES": ["rest_framework.permissions.AllowAny"],
    # Session only. DRF's default also turns on HTTP Basic, which let anyone check passwords on any public endpoint
    # with an "Authorization: Basic" header, outside the login rate limit (independent review 2026-12-19).
    "DEFAULT_AUTHENTICATION_CLASSES": ["rest_framework.authentication.SessionAuthentication"],
    "DEFAULT_THROTTLE_CLASSES": ["config.throttling.AnonRateThrottle"],
    "DEFAULT_THROTTLE_RATES": {
        # Most public reads come from the Next.js server, one address for every visitor, and one build or rebuild asks
        # for every store at once: 120/min would refuse the site itself. A ceiling against floods.
        "anon": "600/min",
        # /api/events comes from the Next.js server (one address for every visitor), which limits each visitor
        # itself (frontend/app/api/events/route.ts). This is only a ceiling against floods.
        "events": "600/min",
        # /api/telegram/miniapp: same reason as events (all calls come from the Next.js server).
        "miniapp": "600/min",
        # /api/telegram/cabinet: genuine calls per Telegram id; calls without Telegram's signature per address.
        "cabinet_forged": "600/min",
        "cabinet": "60/min",
    },
    # Only for a host without CLIENT_IP_HEADER: how many proxies sit in front of the app. 0 = trust REMOTE_ADDR.
    "NUM_PROXIES": int(os.environ.get("NUM_PROXIES", "0")),
    "DEFAULT_SCHEMA_CLASS": "drf_spectacular.openapi.AutoSchema",
}

SPECTACULAR_SETTINGS = {
    "TITLE": "Asadbek Mall Portal API",
    "DESCRIPTION": (
        "Public API for the mall website: read-only stores, floors and map zones, categories, active "
        "promotions and mall info (every text field in both languages: {\"uz\": ..., \"ru\": ...}); "
        "POST /api/events for anonymous analytics; the Telegram Mini App check and tenant cabinet. "
        "/api/admin/*: the staff panel API (session cookie + CSRF + two-factor code, permissions by role; "
        "translated fields as name_uz / name_ru). Demo data is invented."
    ),
    "ENUM_NAME_OVERRIDES": {
        "LanguageEnum": [("uz", "uz"), ("ru", "ru")],
        # Two models have a "kind" field with different choices (public events, staff panel moderation).
        "EventKindEnum": "analytics.models.Event.KINDS",
        "SubmissionKindEnum": "bot.models.Submission.KINDS",
    },
    "VERSION": APP_VERSION,
    "SERVE_INCLUDE_SCHEMA": False,
    "SWAGGER_UI_DIST": "SIDECAR",
    "SWAGGER_UI_FAVICON_HREF": "SIDECAR",
    "REDOC_DIST": "SIDECAR",
}

# Rate limits (login, two-factor, bot, API throttling) keep counters in the cache. A table in the database is shared
# by every gunicorn worker and survives restarts; a per-process LocMemCache let each worker count alone (2 workers =
# 20 login tries instead of 10). The table is created by accounts/migrations/0002_cache_table.py.
# MAX_ENTRIES: the default is 300 rows, after which other visitors' counters would push out the login ones.
CACHES = {
    "default": {
        "BACKEND": "django.core.cache.backends.db.DatabaseCache",
        "LOCATION": "cache_table",
        "OPTIONS": {"MAX_ENTRIES": 50_000},
    }
}

# Admin login: at most 10 POSTs per IP in 15 minutes (config/ratelimit.py).
ADMIN_LOGIN_PATH = "/admin/login/"
ADMIN_LOGIN_MAX_ATTEMPTS = 10
ADMIN_LOGIN_WINDOW = 15 * 60
# The staff panel's password and code steps get the same limit, each with its own counter (bucket name).
PANEL_RATE_LIMITED_POSTS = {
    "/api/admin/auth/login": "panel-login",
    "/api/admin/auth/otp/verify": "panel-otp",
    "/api/admin/auth/otp/confirm": "panel-otp",
    # Both check the current password inside a signed-in session: a stolen session must not guess it freely.
    "/api/admin/auth/password": "panel-password",
    "/api/admin/auth/recovery-codes": "panel-password",
}
# Name shown next to the code in the authenticator app.
OTP_TOTP_ISSUER = "Asadbek admin"

# On-demand revalidation (config/revalidate.py). Both empty = off; pages still refresh within 60 s.
FRONTEND_REVALIDATE_URL = os.environ.get("FRONTEND_REVALIDATE_URL", "")
REVALIDATE_SECRET = os.environ.get("REVALIDATE_SECRET", "")

# Telegram bot (bot/). Token from @BotFather; empty = the bot is off (nothing is sent, the webhook answers 404).
TELEGRAM_BOT_TOKEN = os.environ.get("TELEGRAM_BOT_TOKEN", "")
# Random string given to setWebhook; Telegram sends it back in X-Telegram-Bot-Api-Secret-Token on every request.
TELEGRAM_WEBHOOK_SECRET = os.environ.get("TELEGRAM_WEBHOOK_SECRET", "")
# Public address of the website, used for the bot's "Xaritada ko'rish" / "Saytda ochish" links.
SITE_URL = os.environ.get("SITE_URL", "").rstrip("/")
# A tenant code works this many days (ASSUMPTION, docs/OPEN_QUESTIONS.md).
TENANT_INVITE_DAYS = 7
# At most this many bot updates per Telegram user per minute; the rest are ignored (flood protection).
BOT_UPDATES_PER_MINUTE = 30
