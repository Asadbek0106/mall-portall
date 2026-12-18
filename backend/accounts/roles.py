"""The admin roles from TZ 5 and the developer's table (2026-12-18).

| Role               | Can                                                     | How                       |
|--------------------|---------------------------------------------------------|---------------------------|
| Superadmin         | everything, roles, users                                | Django `is_superuser`     |
| Kontent-menejer    | stores, promotions, approving tenant changes (no roles) | group below               |
| Analitik           | only sees reports                                       | group below               |
| Ijarachi           | only their own store                                    | group + TenantAccount     |
| Tashrif buyuruvchi | sees the site                                           | no account, no role       |

The groups are rebuilt from this table after every `migrate` (and by `manage.py sync_roles`), so the code is the
single source of truth: a permission ticked by hand in the admin is removed on the next deploy.
"""
import logging

from django.contrib.auth.models import Group, Permission
from django.db.models import Q

log = logging.getLogger(__name__)

CONTENT_MANAGER = "Kontent-menejer"
ANALYST = "Analitik"
TENANT = "Ijarachi"

ALL = ("view", "add", "change", "delete")

ROLES = {
    CONTENT_MANAGER: {
        "catalog": {"building": ALL, "floor": ALL, "zone": ALL, "category": ALL, "store": ALL, "product": ALL},
        "promotions": {"promotion": ALL},
        "mallinfo": {"mallinfo": ("view", "change")},
        # Approve or reject tenant changes; give tenants bot codes; take a bot user's tenant rights away.
        "bot": {"submission": ("view", "change"), "tenantinvite": ALL, "botuser": ("view", "change")},
        "admin": {"logentry": ("view",)},
    },
    ANALYST: {
        "analytics": {"report": ("view",)},
    },
    TENANT: {
        # Proxy models in accounts/models.py: every list is filtered to the tenant's own store.
        "accounts": {"mystore": ("view", "change"), "myproduct": ("view", "add", "change"),
                     "mypromotion": ("view", "add", "change"), "myrequest": ("view",)},
    },
}


def permissions_for(spec):
    query = Q(pk__in=[])
    wanted = 0
    for app_label, models in spec.items():
        for model, actions in models.items():
            codenames = [f"{action}_{model}" for action in actions]
            wanted += len(codenames)
            query |= Q(content_type__app_label=app_label, content_type__model=model, codename__in=codenames)
    found = list(Permission.objects.filter(query))
    if len(found) != wanted:
        missing = wanted - len(found)
        raise RuntimeError(f"{missing} permission(s) in accounts/roles.py do not exist; check the model names.")
    return found


def sync_roles(strict=True):
    """Create the groups and set exactly the permissions above. Safe to run any number of times.
    After migrate it is not strict: a model whose migration does not exist yet only gives a warning there,
    while `manage.py sync_roles` and the tests fail loudly."""
    if not strict:
        try:
            sync_roles(strict=True)
        except RuntimeError as error:
            log.warning("Roles not synced: %s", error)
        return
    for name, spec in ROLES.items():
        group, _ = Group.objects.get_or_create(name=name)
        group.permissions.set(permissions_for(spec))


def tenant_store(user):
    """The store this user may manage in the cabinet, or None (not a tenant, or the account was switched off)."""
    if not user.is_authenticated or not user.is_active or user.is_superuser:
        return None
    account = getattr(user, "tenant", None)
    if account is None or not user.groups.filter(name=TENANT).exists():
        return None
    return account.store
