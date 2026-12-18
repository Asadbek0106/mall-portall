"""Local development: ask Telegram for new messages in a loop (no public HTTPS address needed for the bot).

    docker compose exec backend python manage.py run_bot_polling
    docker compose exec backend python manage.py run_bot_polling --site-url https://<tunnel>.trycloudflare.com

--site-url (an https:// address of the site, e.g. the tunnel from `docker compose --profile tunnel up`)
turns on the Mini App: the "📱 Mini App" button left of the message field and the map buttons.
Stops the webhook first, because Telegram allows only one way at a time. Ctrl+C to stop.
"""
import logging
import time

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError

from bot.handlers import handle_update, setup_menu_button
from bot.telegram import BotClient, TelegramError

log = logging.getLogger(__name__)


class Command(BaseCommand):
    help = "Run the Telegram bot with long polling (local development)."

    def add_arguments(self, parser):
        parser.add_argument("--site-url", help="Public https:// address of the site (Mini App and map links)")

    def handle(self, *args, site_url=None, **options):
        if site_url:
            if not site_url.startswith("https://"):
                raise CommandError("--site-url must start with https:// (Telegram opens Mini Apps only over HTTPS).")
            settings.SITE_URL = site_url.rstrip("/")
        client = BotClient()
        try:
            me = client.call("getMe")
            client.call("deleteWebhook")
            mini_app = setup_menu_button(client)
        except TelegramError as error:
            raise CommandError(str(error)) from None
        self.stdout.write(f"Bot @{me.get('username')} is running. Ctrl+C to stop.")
        if mini_app:
            self.stdout.write(f"Mini App button: {settings.SITE_URL}/uz")
        else:
            self.stdout.write("No Mini App button: give --site-url https://... (see README).")
        offset = None
        try:
            while True:
                try:
                    updates = client.call(
                        "getUpdates", offset=offset, timeout=30, allowed_updates=["message", "callback_query"]
                    )
                except TelegramError as error:
                    # A slow or broken connection: wait a little and ask again; nothing is lost on Telegram's side.
                    self.stderr.write(f"{error} - retrying in 3 s")
                    time.sleep(3)
                    continue
                for update in updates or []:
                    offset = update["update_id"] + 1
                    try:
                        handle_update(update, client)
                    except TelegramError as error:
                        self.stderr.write(str(error))
                    except Exception:
                        log.exception("Bot update failed")
        except KeyboardInterrupt:
            self.stdout.write("Stopped.")
