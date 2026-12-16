from django.core.management.base import BaseCommand, CommandError

from catalog.content import REQUIRED, completeness_report
from catalog.models import Store


class Command(BaseCommand):
    help = "Show which published stores lack a name, category, floor, zone or phone (PRD M5)."

    def add_arguments(self, parser):
        parser.add_argument("--strict", action="store_true", help="Exit with an error when anything is missing.")

    def handle(self, *args, strict=False, **options):
        stores = Store.objects.published().select_related("zone__floor").prefetch_related("categories")
        percent, gaps = completeness_report(stores)
        self.stdout.write(f"Published stores: {len(stores)}. Complete ({', '.join(REQUIRED)}): {percent}%")
        for store, missing in gaps:
            self.stdout.write(f"  - {store.slug}: missing {', '.join(missing)}")
        if gaps and strict:
            raise CommandError(f"{len(gaps)} store(s) are incomplete")
        if not gaps:
            self.stdout.write(self.style.SUCCESS("All published stores are complete."))
