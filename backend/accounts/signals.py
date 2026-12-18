"""A tenant account must be able to log in to the admin and must be in the Ijarachi group, and losing the account
must take the rights away (an employee leaves)."""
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
    instance.user.groups.remove(*Group.objects.filter(name=TENANT))
