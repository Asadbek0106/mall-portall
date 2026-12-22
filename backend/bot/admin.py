from django.contrib import admin, messages

from .models import BotUser, Submission, TenantInvite
from .review import ReviewError, approve, reject


@admin.register(TenantInvite)
class TenantInviteAdmin(admin.ModelAdmin):
    """Create a code here and give it to the shop's owner: they send /ijarachi CODE to the bot."""

    list_display = ("store", "code", "expires_at", "used_at", "used_by")
    readonly_fields = ("code", "used_by", "used_at")
    autocomplete_fields = ("store",)
    list_filter = ("used_at",)


@admin.register(BotUser)
class BotUserAdmin(admin.ModelAdmin):
    """Bot users. Clear 'Ijarachi doʻkoni' to take away a tenant's rights (e.g. when an employee leaves)."""

    list_display = ("telegram_id", "language", "tenant_store", "last_seen")
    list_filter = ("language", "tenant_store")
    fields = ("telegram_id", "language", "tenant_store", "created_at", "last_seen")
    readonly_fields = ("telegram_id", "created_at", "last_seen")
    autocomplete_fields = ("tenant_store",)

    def has_add_permission(self, request):
        return False


def summary(submission):
    """One line for the list: the name or title, else the changed fields."""
    p = submission.payload
    if p.get("name") or p.get("title"):
        return p.get("name") or p.get("title")
    return ", ".join(f"{k}: {v}" for k, v in p.items() if k not in ("lang", "uz", "ru"))


@admin.register(Submission)
class SubmissionAdmin(admin.ModelAdmin):
    """Tenant changes from the bot and the Mini App cabinet. Select pending ones and use the action 'Tasdiqlash' or 'Rad etish'."""

    list_display = ("created_at", "store", "kind", "summary", "source", "status", "reviewed_by", "reviewed_at")
    list_filter = ("status", "kind", "store")
    readonly_fields = (
        "store", "sender", "author", "kind", "payload", "product", "promotion", "status", "created_at", "reviewed_by", "reviewed_at",
    )
    fields = readonly_fields + ("review_note",)
    actions = ["approve_selected", "reject_selected"]

    @admin.display(description="Mazmuni")
    def summary(self, obj):
        return summary(obj)

    @admin.display(description="Qayerdan")
    def source(self, obj):
        return f"eski kabinet: {obj.author}" if obj.author_id else "Telegram"

    def has_add_permission(self, request):
        return False

    def has_delete_permission(self, request, obj=None):
        return False  # the history is kept (TZ 5)

    @admin.action(description="Tasdiqlash (saytda va botda chiqadi)", permissions=["change"])
    def approve_selected(self, request, queryset):
        done = 0
        for submission in queryset:
            try:
                approve(submission, request.user)
                done += 1
            except (ReviewError, Exception) as error:  # one bad row must not stop the others
                self.message_user(request, f"{submission}: {error}", messages.ERROR)
        if done:
            self.message_user(request, f"Tasdiqlandi: {done}", messages.SUCCESS)

    @admin.action(description="Rad etish (izohni avval yozib saqlang)", permissions=["change"])
    def reject_selected(self, request, queryset):
        done = 0
        for submission in queryset:
            try:
                reject(submission, request.user, submission.review_note)
                done += 1
            except ReviewError as error:
                self.message_user(request, f"{submission}: {error}", messages.ERROR)
        if done:
            self.message_user(request, f"Rad etildi: {done}", messages.WARNING)
