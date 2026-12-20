"""Creates the table of the shared cache (settings.CACHES, DatabaseCache).

Rate-limit counters (login, two-factor, bot, API throttling) must be shared by every gunicorn worker; with a
per-process cache each worker counted on its own (independent review 2026-12-19). Done in a migration so a deploy
needs only `manage.py migrate`.
"""
from django.core.management import call_command
from django.db import migrations

TABLE = "cache_table"


def create(apps, schema_editor):
    call_command("createcachetable", database=schema_editor.connection.alias, verbosity=0)


def drop(apps, schema_editor):
    schema_editor.execute(f"DROP TABLE IF EXISTS {schema_editor.quote_name(TABLE)}")


class Migration(migrations.Migration):
    dependencies = [("accounts", "0001_initial")]
    operations = [migrations.RunPython(create, drop)]
