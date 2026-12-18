"""A very small Telegram Bot API client (https://core.telegram.org/bots/api).

One HTTPS connection is kept open and reused (keep-alive). Measured 2026-12-17 from the Docker container:
a new connection to api.telegram.org took 2–25 s (slow TLS handshake), a reused one 0.3–0.9 s. With a new
connection per call, a button press was answered after Telegram's deadline ("query is too old"), so the
connection is reused. The token is read from settings and never logged. Tests replace the client with a fake.
"""
import http.client
import json
import logging
import threading

from django.conf import settings

log = logging.getLogger(__name__)
HOST = "api.telegram.org"
TIMEOUT = 20  # seconds for a normal call
LONG_POLL = 30  # getUpdates waits this long for news; its timeout is longer
# The server may close an idle keep-alive connection; the request did not reach Telegram, so one retry is safe.
STALE = (http.client.RemoteDisconnected, BrokenPipeError, ConnectionResetError, http.client.CannotSendRequest)


class TelegramError(Exception):
    pass


class BotClient:
    def __init__(self, token=None):
        self.token = token if token is not None else settings.TELEGRAM_BOT_TOKEN
        self._conn = None
        self._lock = threading.Lock()

    def _close(self):
        if self._conn:
            self._conn.close()
        self._conn = None

    def _send(self, method, body, timeout):
        if self._conn is None:
            self._conn = http.client.HTTPSConnection(HOST, timeout=timeout)
        self._conn.timeout = timeout
        if self._conn.sock:
            self._conn.sock.settimeout(timeout)
        self._conn.request(
            "POST", f"/bot{self.token}/{method}", body=body, headers={"Content-Type": "application/json"}
        )
        response = self._conn.getresponse()
        return json.loads(response.read() or b"{}")

    def call(self, method, **params):
        if not self.token:
            raise TelegramError("TELEGRAM_BOT_TOKEN is empty")
        body = json.dumps({k: v for k, v in params.items() if v is not None}).encode()
        timeout = LONG_POLL + 10 if method == "getUpdates" else TIMEOUT
        with self._lock:
            try:
                try:
                    data = self._send(method, body, timeout)
                except STALE:
                    self._close()
                    data = self._send(method, body, timeout)
            except (OSError, http.client.HTTPException, ValueError) as error:
                self._close()
                # Only the reason: the URL holds the token.
                raise TelegramError(f"{method}: network error ({type(error).__name__}: {error})") from None
        if not data.get("ok"):
            raise TelegramError(f"{method}: {data.get('description', 'unknown error')}")
        return data.get("result")


_shared = None


def shared_client():
    """One client per process for the webhook, so its connection is reused between updates too."""
    global _shared
    if _shared is None or _shared.token != settings.TELEGRAM_BOT_TOKEN:
        _shared = BotClient()
    return _shared
