from django.apps import AppConfig


class CatalogConfig(AppConfig):
    name = "catalog"
    verbose_name = "Katalog"

    def ready(self):
        # Rebuild the frontend pages when public content changes (stores, floors, promotions, mall info).
        from config.revalidate import connect_signals

        connect_signals()
