"""Password rule failures as codes the staff panel turns into uz/ru text (admin/lib/passwordErrors.ts).

Django's own messages for these rules are English in the "uz" locale (and "too short" is English in "ru" too),
so the panel showed "This password is too common.". Codes keep the API language-neutral, like the login codes.
"""
from django.contrib.auth import get_user_model

# Django validator code -> our code. A parameter, when there is one, follows a colon: "password_too_short:8".
KNOWN = {"password_too_common", "password_entirely_numeric", "password_too_short", "password_too_similar"}


def password_problems(error):
    """django.core.exceptions.ValidationError from validate_password() -> ["password_too_short:8", ...]."""
    out = []
    for item in error.error_list:
        code, params = item.code, item.params or {}
        if code not in KNOWN:
            out.extend(item.messages)  # a validator we do not know: its own text
        elif code == "password_too_short":
            out.append(f"password_too_short:{params.get('min_length', '')}")
        elif code == "password_too_similar":
            out.append(f"password_too_similar:{field_of(params.get('verbose_name'))}")
        else:
            out.append(code)
    return out


def field_of(verbose_name):
    """The similarity rule names the field by its verbose name ("username"); give the panel the field itself."""
    for field in get_user_model()._meta.get_fields():
        if str(getattr(field, "verbose_name", "")) == str(verbose_name):
            return field.name
    return ""
