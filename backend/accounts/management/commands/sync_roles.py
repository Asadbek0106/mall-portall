from django.core.management.base import BaseCommand

from accounts.roles import ROLES, sync_roles


class Command(BaseCommand):
    help = "Create the admin role groups and set their permissions from accounts/roles.py (also runs after migrate)."

    def handle(self, *args, **options):
        sync_roles()
        self.stdout.write(self.style.SUCCESS(f"Roles synced: {', '.join(ROLES)}"))
