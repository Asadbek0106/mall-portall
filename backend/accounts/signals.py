"""An old tenant login is always in the Ijarachi group, which keeps it out of the staff panel (adminapi/permissions.py)
and out of /admin/ (accounts/admin_site.py)."""
from django.contrib.auth.models import Group
from django.db.models.signals import post_delete, post_save
from django.dispatch import receiver

from .models import TenantAccount
from .roles import TENANT


@receiver(post_save, sender=TenantAccount)
def give_tenant_role(sender, instance, **kwargs):
    user = instance.user
    if not user.is_staff:
        user.is_staff = True
        user.save(update_fields=["is_staff"])
    user.groups.add(Group.objects.get_or_create(name=TENANT)[0])


@receiver(post_delete, sender=TenantAccount)
def take_tenant_role(sender, instance, **kwargs):
    user = instance.user
    user.groups.remove(*Group.objects.filter(name=TENANT))
    # Without the group nothing marks the account as a tenant's, so its staff flag must go too (e.g. the store was
    # deleted); otherwise the staff panel would let it start a login. update(): the user itself may be being deleted.
    if not user.is_superuser and not user.groups.exists():
        type(user).objects.filter(pk=user.pk).update(is_staff=False)
