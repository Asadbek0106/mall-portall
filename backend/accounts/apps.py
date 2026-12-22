from django.apps import AppConfig
from django.db.models.signals import post_migrate


class AccountsConfig(AppConfig):
    name = "accounts"
    verbose_name = "Rollar va ijarachilar"

    def ready(self):
        from . import signals  # noqa: F401  (signals: tenant account -> group and staff flag)

        from .roles import sync_roles

        # Runs after every migrate. This app is last in INSTALLED_APPS, so every model's permissions exist by then.
        post_migrate.connect(lambda **kwargs: sync_roles(strict=False), sender=self, weak=False)
