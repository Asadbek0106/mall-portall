"""Production: tell Telegram where to send updates and set the command menu.

    python manage.py set_bot_webhook https://<backend-domain>
    python manage.py set_bot_webhook --delete
"""
from django.conf import settings
from django.core.management.base import BaseCommand, CommandError

from bot.handlers import setup_menu_button
from bot.telegram import BotClient, TelegramError

COMMANDS = {
    "uz": [("start", "Boshlash"), ("menu", "Menyu"), ("til", "Tilni oʻzgartirish"), ("ijarachi", "Ijarachi rejimi")],
    "ru": [("start", "Начать"), ("menu", "Меню"), ("til", "Сменить язык"), ("ijarachi", "Режим арендатора")],
}


class Command(BaseCommand):
    help = "Set (or delete) the Telegram webhook and the bot's command list."

    def add_arguments(self, parser):
        parser.add_argument("base_url", nargs="?", help="Public HTTPS address of the backend")
        parser.add_argument("--delete", action="store_true")

    def handle(self, *args, base_url=None, delete=False, **options):
        client = BotClient()
        try:
            if delete:
                client.call("deleteWebhook")
                self.stdout.write("Webhook deleted.")
                return
            if not base_url or not base_url.startswith("https://"):
                raise CommandError("Give the backend's public https:// address.")
            if not settings.TELEGRAM_WEBHOOK_SECRET:
                raise CommandError("TELEGRAM_WEBHOOK_SECRET is empty.")
            client.call(
                "setWebhook",
                url=f"{base_url.rstrip('/')}/api/telegram/webhook",
                secret_token=settings.TELEGRAM_WEBHOOK_SECRET,
                allowed_updates=["message", "callback_query"],
            )
            for lang, commands in COMMANDS.items():
                client.call(
                    "setMyCommands",
                    commands=[{"command": c, "description": d} for c, d in commands],
                    language_code=lang,
                )
            client.call("setMyCommands", commands=[{"command": c, "description": d} for c, d in COMMANDS["uz"]])
            menu = setup_menu_button(client)
        except TelegramError as error:
            raise CommandError(str(error)) from None
        self.stdout.write("Webhook and commands set." + (" Mini App menu button set." if menu else " No Mini App button: SITE_URL is not https."))
