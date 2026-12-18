"""Replaces Django's default admin site with accounts.admin_site.StaffAdminSite (listed in INSTALLED_APPS).

Kept apart from admin_site.py: this module is imported while apps load, before models can be imported.
"""
from django.contrib.admin.apps import AdminConfig


class StaffAdminConfig(AdminConfig):
    default_site = "accounts.admin_site.StaffAdminSite"
