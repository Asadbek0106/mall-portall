"""What the bot answers. One entry point: handle_update(update, client).

The customer part follows TZ section 4 (menu of 7 items, store card with "Xaritada ko'rish") and section 3
(language, store/category search, promotions, address, contact; the same database as the site).
The tenant part follows TZ sections 4 and 5 and the developer's price rule (PRD U8, U9): new products,
new promotions, promotion edits and stock changes wait for an admin; a price change takes effect at once.
Every text from the database or from a user is HTML-escaped before it is sent (outside text is data).
"""
import html
import logging
import re
from datetime import datetime, timedelta

from django.conf import settings
from django.core.cache import cache
from django.db import transaction
from django.utils import timezone

from analytics.models import Event
from analytics.views import record
from catalog.models import Building, Category, Floor, Product, Store
from mallinfo.models import MallInfo
from promotions.models import Promotion

from .models import BotUser, Submission, TenantInvite
from .search import search_stores
from .telegram import TelegramError
from .review import FIRST_DAY, LAST_DAY
from .texts import KIND, MENU_KEYS, STATUS, TEXTS, t

log = logging.getLogger(__name__)
PAGE_SIZE = 8
MAX_LIST = 10
LIMITS = {"name": 120, "title": 150, "conditions": 1000}
DATE_RE = re.compile(r"^\s*(\d{1,2})\.(\d{1,2})\.(\d{4})\s*$")


# ---------- small helpers ----------

def esc(value):
    return html.escape(str(value or ""), quote=False)


def tr(obj, field, lang):
    """A translated field in the user's language, falling back to Uzbek."""
    return getattr(obj, f"{field}_{lang}", None) or getattr(obj, f"{field}_uz", None) or ""


def site_link(path):
    return f"{settings.SITE_URL}{path}" if settings.SITE_URL else None


def can_button(url):
    # Telegram accepts link buttons only with public addresses; a Mini App (web_app) needs HTTPS.
    return bool(url) and url.startswith("https://")


def link_button(text, url, mini_app=False):
    return {"text": text, "web_app": {"url": url}} if mini_app else {"text": text, "url": url}


def map_path(lang, store=None, building=None):
    """Same address as frontend/lib/place.ts mapHref."""
    params = []
    zone_floor = store.zone.floor if store and store.zone_id else None
    code = building or (zone_floor.building.code if zone_floor and zone_floor.building_id else None)
    if code:
        params.append(f"building={code}")
    if zone_floor:
        params.append(f"floor={zone_floor.number}")
    if store:
        params.append(f"store={store.slug}")
    return f"/{lang}/map" + (f"?{'&'.join(params)}" if params else "")


def place_label(store, lang):
    if not store.zone_id:
        return t(lang, "no_place")
    floor = store.zone.floor
    floor_text = t(lang, "floor_n", n=floor.number)
    if floor.building_id:
        return t(lang, "building_floor", building=tr(floor.building, "name", lang), floor=floor_text)
    return floor_text


def stores_qs():
    return Store.objects.published().select_related("zone__floor__building").prefetch_related("categories")


def fmt_date(value):
    return timezone.localtime(value).strftime("%d.%m.%Y")


def fmt_price(lang, price):
    if price is None:
        return t(lang, "no_price")
    return t(lang, "price_sum", price=f"{price:,}".replace(",", " "))


def parse_date(text):
    m = DATE_RE.match(text or "")
    if not m:
        return None
    try:
        day = datetime(int(m.group(3)), int(m.group(2)), int(m.group(1))).date()
        return day if FIRST_DAY <= day <= LAST_DAY else None
    except ValueError:
        return None


def day_start(day):
    return timezone.make_aware(datetime(day.year, day.month, day.day))


class Bot:
    def __init__(self, client, user, chat_id):
        self.client = client
        self.user = user
        self.chat_id = chat_id

    @property
    def lang(self):
        return self.user.language or "uz"

    def t(self, key, **values):
        return t(self.lang, key, **values)

    def send(self, text, buttons=None, keyboard=None):
        markup = None
        if buttons:
            markup = {"inline_keyboard": buttons}
        elif keyboard:
            markup = keyboard
        self.client.call(
            "sendMessage",
            chat_id=self.chat_id,
            text=text,
            parse_mode="HTML",
            disable_web_page_preview=True,
            reply_markup=markup,
        )

    def main_keyboard(self):
        labels = [self.t(k) for k in MENU_KEYS]
        rows = [labels[0:2], labels[2:4], labels[4:6], labels[6:7]]
        return {"keyboard": [[{"text": x} for x in row] for row in rows], "resize_keyboard": True, "is_persistent": True}

    def save(self):
        # Never tenant_store: a slow Telegram call may lie between loading the user and this save, and staff may have
        # unlinked the account meanwhile; writing the old store back would give the access back.
        self.user.save(update_fields=["language", "state", "draft", "last_seen"])

    # ---------- customer part ----------

    def ask_language(self):
        self.send(
            t("uz", "choose_language"),
            buttons=[[{"text": "Oʻzbekcha", "callback_data": "lang:uz"}, {"text": "Русский", "callback_data": "lang:ru"}]],
        )

    def welcome(self):
        mall = MallInfo.load()
        self.send(self.t("welcome", mall=esc(mall.name if mall else "")), keyboard=self.main_keyboard())

    def set_language(self, lang):
        self.user.language = lang if lang in TEXTS else "uz"
        self.save()
        self.send(self.t("language_set"), keyboard=self.main_keyboard())
        self.welcome()

    def find_prompt(self):
        categories = Category.objects.all()
        buttons, row = [], []
        for c in categories:
            row.append({"text": tr(c, "name", self.lang), "callback_data": f"cat:{c.slug}:1"})
            if len(row) == 2:
                buttons.append(row)
                row = []
        if row:
            buttons.append(row)
        self.send(self.t("find_prompt"), buttons=buttons)

    def store_list(self, title, stores, page, callback_prefix):
        pages = max(1, (len(stores) + PAGE_SIZE - 1) // PAGE_SIZE)
        page = min(max(1, page), pages)
        chunk = stores[(page - 1) * PAGE_SIZE : page * PAGE_SIZE]
        buttons = [
            [{"text": f"{s.name} · {place_label(s, self.lang)}", "callback_data": f"st:{s.id}"}] for s in chunk
        ]
        nav = []
        if page > 1:
            nav.append({"text": self.t("prev"), "callback_data": f"{callback_prefix}:{page - 1}"})
        if page < pages:
            nav.append({"text": self.t("next"), "callback_data": f"{callback_prefix}:{page + 1}"})
        if nav:
            buttons.append(nav)
        text = title if pages == 1 else f"{title}\n{self.t('page', page=page, pages=pages)}"
        self.send(text, buttons=buttons)

    def search(self, query, page=1, count=False):
        stores, approximate = search_stores(list(stores_qs()), query)
        if count:  # a new search, not a page of an old one (TZ 3 analytics)
            record(Event.SEARCH, query=" ".join(query.lower().split())[:100], results=len(stores), lang=self.lang)
        if not stores:
            self.send(self.t("not_found", q=esc(query)))
            self.find_prompt()
            return
        self.user.draft = {**self.user.draft, "q": query}
        self.save()
        title = self.t("found_near" if approximate else "found", count=len(stores))
        self.store_list(title, stores, page, "q")

    def category(self, slug, page):
        category = Category.objects.filter(slug=slug).first()
        if not category:
            return
        stores = list(stores_qs().filter(categories=category))
        self.store_list(
            self.t("category_title", name=esc(tr(category, "name", self.lang)), count=len(stores)),
            stores,
            page,
            f"cat:{slug}",
        )

    def store_card(self, store_id):
        store = stores_qs().filter(id=store_id).first()
        if not store:
            return
        lang = self.lang
        record(Event.STORE_VIEW, store=store, lang=lang)
        lines = [f"<b>{esc(store.name)}</b>"]
        categories = ", ".join(tr(c, "name", lang) for c in store.categories.all())
        rows = [
            ("card_category", categories),
            ("card_place", place_label(store, lang)),
            ("card_goods", tr(store, "product_types", lang)),
            ("card_hours", tr(store, "working_hours", lang)),
            ("card_phone", store.phone),
            ("card_telegram", f"@{store.telegram}" if store.telegram else ""),
        ]
        lines += [f"{self.t(key)}: {esc(value)}" for key, value in rows if value]  # empty fields are not shown
        description = tr(store, "description", lang)
        if description:
            lines += ["", esc(description)]

        buttons = []
        map_url = site_link(map_path(lang, store))
        page_url = site_link(f"/{lang}/stores/{store.slug}")
        if can_button(map_url):
            # TZ 4: the map opens as a Telegram Mini App (the site's mobile map page).
            buttons.append([link_button(self.t("btn_on_map"), map_url, mini_app=True)])
            buttons.append([link_button(self.t("btn_on_site"), page_url)])
        elif map_url:
            lines += ["", f"{self.t('btn_on_map')}: {map_url}", f"{self.t('btn_on_site')}: {page_url}"]
        else:
            lines += ["", self.t("no_site")]
        if store.telegram:
            buttons.append([link_button(self.t("btn_telegram"), f"https://t.me/{store.telegram}")])
        extra = []
        if Product.objects.published().filter(store=store).exists():
            extra.append({"text": self.t("btn_products"), "callback_data": f"pr:{store.id}"})
        if Promotion.objects.active().filter(store=store).exists():
            extra.append({"text": self.t("btn_store_promos"), "callback_data": f"sp:{store.id}"})
        if extra:
            buttons.append(extra)
        self.send("\n".join(lines), buttons=buttons or None)

    def products(self, store_id):
        store = stores_qs().filter(id=store_id).first()
        if not store:
            return
        items = Product.objects.published().filter(store=store)
        if not items:
            self.send(self.t("no_products"))
            return
        lines = [self.t("products_title", store=esc(store.name))]
        for p in items:
            stock = self.t("in_stock" if p.in_stock else "out_of_stock")
            lines.append(f"• {esc(p.name)} — {fmt_price(self.lang, p.price)} ({stock})")
        self.send("\n".join(lines), buttons=[[{"text": store.name, "callback_data": f"st:{store.id}"}]])

    def promotions(self, store_id=None):
        promos = Promotion.objects.active().select_related("store")
        if store_id:
            promos = promos.filter(store_id=store_id)
        else:
            record(Event.PROMO_VIEW, lang=self.lang)
        promos = list(promos[:MAX_LIST])
        if not promos:
            self.send(self.t("no_promos"))
            return
        lines = [self.t("promos_title")]
        buttons, seen = [], set()
        for p in promos:
            owner = p.store.name if p.store else self.t("promo_mall")
            lines += [
                "",
                f"<b>{esc(tr(p, 'title', self.lang))}</b>",
                f"{esc(owner)} · {self.t('promo_until', date=fmt_date(p.ends_at))}",
            ]
            conditions = tr(p, "conditions", self.lang)
            if conditions:
                lines.append(esc(conditions))
            if p.store and p.store_id not in seen:
                seen.add(p.store_id)
                buttons.append([{"text": p.store.name, "callback_data": f"st:{p.store_id}"}])
        self.send("\n".join(lines), buttons=buttons or None)

    def map_menu(self):
        lang = self.lang
        entries = [(tr(b, "name", lang), site_link(map_path(lang, building=b.code))) for b in Building.objects.all()]
        entries.append((self.t("map_all"), site_link(map_path(lang))))
        if not settings.SITE_URL:
            self.send(f"{self.t('map_title')}\n{self.t('no_site')}")
        elif can_button(entries[-1][1]):
            self.send(self.t("map_title"), buttons=[[link_button(name, url, mini_app=True)] for name, url in entries])
        else:
            self.send("\n".join([self.t("map_title")] + [f"{name}: {url}" for name, url in entries]))

    def about(self):
        mall = MallInfo.load()
        if not mall:
            self.send(self.t("not_filled"))
            return
        text = self.t(
            "about",
            mall=esc(mall.name),
            buildings=Building.objects.count(),
            floors=Floor.objects.count(),
            stores=Store.objects.published().count(),
        )
        url = site_link(f"/{self.lang}/about")
        if url:
            text += "\n" + self.t("about_more", url=url)
        self.send(text)

    def address(self):
        mall = MallInfo.load()
        if not mall:
            self.send(self.t("not_filled"))
            return
        self.send(
            self.t("address", address=esc(tr(mall, "address", self.lang)), hours=esc(tr(mall, "working_hours", self.lang)))
        )

    def contact(self):
        mall = MallInfo.load()
        if not mall:
            self.send(self.t("not_filled"))
            return
        lines = [self.t("contact")]
        if mall.phone:
            lines.append(self.t("contact_phone", phone=esc(mall.phone)))
        if mall.telegram:
            lines.append(self.t("contact_telegram", telegram=esc(mall.telegram)))
        self.send("\n".join(lines))

    # ---------- tenant part ----------

    @property
    def store(self):
        return self.user.tenant_store

    def link_tenant(self, code):
        invite = TenantInvite.objects.select_related("store").filter(code=code.strip().upper()).first()
        if not invite or not invite.usable():
            self.send(self.t("tenant_bad_code"))
            return
        with transaction.atomic():
            invite.used_by = self.user
            invite.used_at = timezone.now()
            invite.save()
            self.user.tenant_store = invite.store
            self.user.save(update_fields=["tenant_store"])
            self.user.reset()
            self.save()
        self.send(self.t("tenant_linked", store=esc(invite.store.name)))
        self.tenant_menu()

    def tenant_menu(self):
        if not self.store:
            self.send(self.t("tenant_ask_code"))
            return
        cabinet = site_link(f"/{self.lang}/cabinet")
        self.send(
            self.t("tenant_menu", store=esc(self.store.name)),
            buttons=([[link_button(self.t("t_cabinet"), cabinet, mini_app=True)]] if can_button(cabinet) else []) + [
                [{"text": self.t("t_add_product"), "callback_data": "t:addp"}],
                [{"text": self.t("t_add_promo"), "callback_data": "t:addpr"}],
                [
                    {"text": self.t("t_my_products"), "callback_data": "t:myp"},
                    {"text": self.t("t_my_promos"), "callback_data": "t:mypr"},
                ],
                [{"text": self.t("t_history"), "callback_data": "t:hist"}],
            ],
        )

    def ask(self, state, key, **draft):
        self.user.state = state
        self.user.draft = {**self.user.draft, **draft}
        self.save()
        self.send(self.t(key))

    def cancel_buttons(self):
        return [[{"text": self.t("t_send"), "callback_data": "t:send"}, {"text": self.t("t_cancel"), "callback_data": "t:cancel"}]]

    def summary(self):
        d = self.user.draft
        if d.get("kind") == Submission.PRODUCT_NEW:
            stock = self.t("in_stock" if d.get("in_stock") else "out_of_stock")
            return self.t("s_product", name=esc(d["name"]), price=fmt_price(self.lang, d.get("price")), stock=stock)
        promo = Promotion.objects.filter(id=d.get("promotion_id")).first()
        title = d.get("title") or (tr(promo, "title", self.lang) if promo else "")
        conditions = d.get("conditions") or (tr(promo, "conditions", self.lang) if promo else "")
        start = d.get("start") or (timezone.localtime(promo.starts_at).strftime("%d.%m.%Y") if promo else "")
        end = d.get("end") or (fmt_date(promo.ends_at - timedelta(seconds=1)) if promo else "")
        return self.t("s_promo", title=esc(title), conditions=esc(conditions), start=start, end=end)

    def confirm(self):
        self.user.state = "confirm"
        self.save()
        self.send(self.t("t_confirm", summary=self.summary()), buttons=self.cancel_buttons())

    def dialog(self, text):
        """A step of a tenant dialog: the user typed an answer."""
        state, text = self.user.state, (text or "").strip()
        if state in ("p_name", "pr_title", "e_title", "pr_cond", "e_cond"):
            field = {"p_name": "name", "pr_title": "title", "e_title": "title"}.get(state, "conditions")
            if not text:
                return
            if len(text) > LIMITS[field]:
                self.send(self.t("t_too_long", max=LIMITS[field]))
                return
            self.user.draft[field] = text
            if state == "p_name":
                self.ask("p_price", "t_ask_price")
            elif state == "pr_title":
                self.ask("pr_cond", "t_ask_promo_conditions")
            elif state == "pr_cond":
                self.ask("pr_start", "t_ask_start")
            else:
                self.confirm()
        elif state in ("p_price", "price"):
            if text == "-":
                price = None
            elif text.replace(" ", "").isdigit() and len(text) <= 12:
                price = int(text.replace(" ", ""))
            else:
                self.send(self.t("t_bad_price"))
                return
            if state == "p_price":
                self.user.draft["price"] = price
                self.user.state = "p_stock"
                self.save()
                self.send(
                    self.t("t_ask_stock"),
                    buttons=[[{"text": self.t("yes"), "callback_data": "t:stk:1"}, {"text": self.t("no"), "callback_data": "t:stk:0"}]],
                )
            else:
                self.change_price(price)
        elif state in ("pr_start", "e_start", "pr_end", "e_end"):
            day = parse_date(text)
            if not day:
                self.send(self.t("t_bad_date"))
                return
            if state.endswith("start"):
                self.user.draft["start"] = day.strftime("%d.%m.%Y")
                self.ask(state.replace("start", "end"), "t_ask_end")
                return
            start = parse_date(self.user.draft["start"])
            if day < start:
                self.send(self.t("t_bad_range"))
                return
            self.user.draft["end"] = day.strftime("%d.%m.%Y")
            self.confirm()
        else:
            self.user.reset()
            self.save()
            self.send(self.t("unknown"))

    def own_product(self, product_id):
        return Product.objects.filter(id=product_id, store=self.store).first() if self.store else None

    def own_promo(self, promo_id):
        return Promotion.objects.filter(id=promo_id, store=self.store).first() if self.store else None

    def change_price(self, price):
        product = self.own_product(self.user.draft.get("product_id"))
        self.user.reset()
        self.save()
        if not product:
            return
        old = product.price
        product.price = price
        product.save(update_fields=["price", "updated_at"])
        Submission.objects.create(
            store=self.store,
            sender=self.user,
            kind=Submission.PRODUCT_PRICE,
            product=product,
            payload={"old": old, "new": price},
            status=Submission.APPLIED,
        )
        self.send(self.t("t_price_done", price=fmt_price(self.lang, price)))

    def submit(self):
        d, lang = self.user.draft, self.lang
        kind = d.get("kind")
        sub = Submission(store=self.store, sender=self.user, kind=kind)
        if kind == Submission.PRODUCT_NEW:
            sub.payload = {"name": d["name"], "price": d.get("price"), "in_stock": d.get("in_stock", True)}
        elif kind == Submission.PROMO_NEW:
            sub.payload = {"lang": lang, "title": d["title"], "conditions": d["conditions"], "start": d["start"], "end": d["end"]}
        elif kind == Submission.PROMO_EDIT:
            promo = self.own_promo(d.get("promotion_id"))
            if not promo:
                return
            sub.promotion = promo
            sub.payload = {"lang": lang, **{k: d[k] for k in ("title", "conditions", "start", "end") if k in d}}
        else:
            return
        sub.save()
        self.user.reset()
        self.save()
        self.send(self.t("t_sent"))

    def my_products(self):
        items = list(Product.objects.filter(store=self.store)[:30])
        if not items:
            self.send(self.t("t_no_products"))
            return
        self.send(
            self.t("t_my_products"),
            buttons=[[{"text": f"{p.name} · {fmt_price(self.lang, p.price)}", "callback_data": f"t:p:{p.id}"}] for p in items],
        )

    def product_actions(self, product_id):
        p = self.own_product(product_id)
        if not p:
            self.send(self.t("t_not_tenant"))
            return
        stock = self.t("in_stock" if p.in_stock else "out_of_stock")
        self.send(
            self.t("t_product_actions", name=esc(p.name), price=fmt_price(self.lang, p.price), stock=stock),
            buttons=[
                [{"text": self.t("t_change_price"), "callback_data": f"t:price:{p.id}"}],
                [{"text": self.t("t_toggle_stock"), "callback_data": f"t:stock:{p.id}"}],
            ],
        )

    def toggle_stock(self, product_id):
        p = self.own_product(product_id)
        if not p:
            self.send(self.t("t_not_tenant"))
            return
        Submission.objects.create(
            store=self.store, sender=self.user, kind=Submission.PRODUCT_STOCK, product=p, payload={"in_stock": not p.in_stock}
        )
        self.send(self.t("t_stock_sent"))

    def my_promos(self):
        promos = list(Promotion.objects.filter(store=self.store, ends_at__gt=timezone.now())[:MAX_LIST])
        if not promos:
            self.send(self.t("t_no_promos"))
            return
        for p in promos:
            self.send(
                f"<b>{esc(tr(p, 'title', self.lang))}</b>\n{fmt_date(p.starts_at)} — {fmt_date(p.ends_at - timedelta(seconds=1))}",
                buttons=[[{"text": self.t("t_edit_promo"), "callback_data": f"t:e:{p.id}"}]],
            )

    def history(self):
        subs = list(Submission.objects.filter(store=self.store)[:MAX_LIST])
        if not subs:
            self.send(self.t("t_history_empty"))
            return
        lines = [self.t("t_history")]
        for s in subs:
            what = s.payload.get("name") or s.payload.get("title") or (s.product.name if s.product else "") or (
                tr(s.promotion, "title", self.lang) if s.promotion else ""
            )
            line = f"• {timezone.localtime(s.created_at):%d.%m} {KIND[self.lang][s.kind]}: {esc(what)} — {STATUS[self.lang][s.status]}"
            if s.review_note:
                line += f" ({esc(s.review_note)})"
            lines.append(line)
        self.send("\n".join(lines))

    def tenant_callback(self, parts):
        if not self.store:
            self.send(self.t("t_not_tenant"))
            return
        action = parts[1] if len(parts) > 1 else ""
        arg = parts[2] if len(parts) > 2 else ""
        if action == "menu":
            self.tenant_menu()
        elif action == "addp":
            self.user.draft = {"kind": Submission.PRODUCT_NEW}
            self.ask("p_name", "t_ask_product_name")
        elif action == "addpr":
            self.user.draft = {"kind": Submission.PROMO_NEW}
            self.ask("pr_title", "t_ask_promo_title")
        elif action == "stk" and self.user.state == "p_stock":
            self.user.draft["in_stock"] = arg == "1"
            self.confirm()
        elif action == "send" and self.user.state == "confirm":
            self.submit()
        elif action == "cancel":
            self.user.reset()
            self.save()
            self.send(self.t("t_cancelled"))
        elif action == "myp":
            self.my_products()
        elif action == "p" and arg.isdigit():
            self.product_actions(int(arg))
        elif action == "price" and arg.isdigit():
            if self.own_product(int(arg)):
                self.user.draft = {"product_id": int(arg)}
                self.ask("price", "t_ask_price")
            else:
                self.send(self.t("t_not_tenant"))
        elif action == "stock" and arg.isdigit():
            self.toggle_stock(int(arg))
        elif action == "mypr":
            self.my_promos()
        elif action == "e" and arg.isdigit():
            if not self.own_promo(int(arg)):
                self.send(self.t("t_not_tenant"))
                return
            self.send(
                self.t("t_edit_which"),
                buttons=[
                    [{"text": self.t(f"f_{f}"), "callback_data": f"t:ef:{arg}:{f}"}] for f in ("title", "conditions", "dates")
                ],
            )
        elif action == "ef" and arg.isdigit() and len(parts) > 3:
            if not self.own_promo(int(arg)):
                self.send(self.t("t_not_tenant"))
                return
            self.user.draft = {"kind": Submission.PROMO_EDIT, "promotion_id": int(arg)}
            state, key = {
                "title": ("e_title", "t_ask_promo_title"),
                "conditions": ("e_cond", "t_ask_promo_conditions"),
                "dates": ("e_start", "t_ask_start"),
            }.get(parts[3], ("", ""))
            if state:
                self.ask(state, key)
        elif action == "hist":
            self.history()


# ---------- entry point ----------

def too_many(telegram_id):
    key = f"bot-rate:{telegram_id}"
    cache.add(key, 0, timeout=60)
    try:
        count = cache.incr(key)
    except ValueError:
        cache.set(key, 1, timeout=60)
        count = 1
    return count > settings.BOT_UPDATES_PER_MINUTE, count == settings.BOT_UPDATES_PER_MINUTE + 1


def menu_action(text):
    """Which menu item a text is, in either language (a user may have switched language)."""
    for lang in TEXTS:
        for key in MENU_KEYS:
            if text == TEXTS[lang][key]:
                return key
    return None


def handle_update(update, client):
    message = update.get("message")
    callback = update.get("callback_query")
    source = message or callback
    if not source:
        return
    sender = source.get("from") or {}
    chat = (message or (callback.get("message") or {})).get("chat") or {}
    # Only private chats: the bot is for one person at a time (no group use in the TZ).
    if not sender.get("id") or chat.get("type") != "private":
        return
    limited, first_time = too_many(sender["id"])
    user, _ = BotUser.objects.get_or_create(telegram_id=sender["id"])
    bot = Bot(client, user, chat["id"])
    if callback:
        # Stops the button's loading clock. Best effort: if Telegram says the press is too old (the bot was
        # offline or slow), the press is still handled below instead of being lost.
        try:
            client.call("answerCallbackQuery", callback_query_id=callback["id"])
        except TelegramError as error:
            log.info("answerCallbackQuery skipped: %s", error)
    if limited:
        if first_time:
            bot.send(bot.t("too_fast"))
        return
    if callback:
        handle_callback(bot, callback.get("data") or "")
    else:
        handle_text(bot, message.get("text") or "")


def handle_text(bot, text):
    text = text.strip()
    if text.startswith("/start"):
        bot.user.reset()
        bot.save()
        bot.ask_language() if not bot.user.language else bot.welcome()
        return
    if not bot.user.language:
        bot.ask_language()
        return
    if text.startswith("/ijarachi") or text.startswith("/tenant"):
        bot.user.reset()
        bot.save()
        code = text.split(maxsplit=1)[1] if len(text.split()) > 1 else ""
        bot.link_tenant(code) if code else bot.tenant_menu()
        return
    action = menu_action(text) or {"/til": "menu_language", "/menu": "menu", "/aksiyalar": "menu_promos"}.get(text)
    if action:
        bot.user.reset()  # a menu tap ends an unfinished tenant dialog
        bot.save()
        {
            "menu_find": bot.find_prompt,
            "menu_map": bot.map_menu,
            "menu_promos": bot.promotions,
            "menu_about": bot.about,
            "menu_address": bot.address,
            "menu_contact": bot.contact,
            "menu_language": bot.ask_language,
            "menu": bot.welcome,
        }[action]()
        return
    if bot.user.state:
        if bot.store:
            bot.dialog(text)
        else:
            bot.user.reset()
            bot.save()
        return
    if text.startswith("/"):
        bot.send(bot.t("unknown"))
        return
    if text:
        bot.search(text[:100], count=True)


def handle_callback(bot, data):
    parts = data.split(":")
    kind = parts[0]
    if kind == "lang" and len(parts) == 2:
        bot.set_language(parts[1])
        return
    if not bot.user.language:
        bot.ask_language()
        return
    num = parts[-1] if parts[-1].isdigit() else None
    if kind == "st" and num:
        bot.store_card(int(num))
    elif kind == "pr" and num:
        bot.products(int(num))
    elif kind == "sp" and num:
        bot.promotions(store_id=int(num))
    elif kind == "cat" and len(parts) == 3 and num:
        bot.category(parts[1], int(num))
    elif kind == "q" and num and bot.user.draft.get("q"):
        bot.search(bot.user.draft["q"], int(num))
    elif kind == "t":
        bot.tenant_callback(parts)


# The developer's example (screenshot A2, 2026-12-17): a "Mini App" button left of the message field.
MINI_APP_BUTTON = "📱 Mini App"


def menu_button(site_url=None):
    """The button left of the message field that opens the site as a Mini App (TZ 4): the home page, where the
    map, stores and promotions are one tap away. One text for everyone; the site then switches to the person's
    language (bot/miniapp.py). None without HTTPS, which Telegram requires for Mini Apps."""
    site_url = settings.SITE_URL if site_url is None else site_url
    if not can_button(site_url):
        return None
    return {"type": "web_app", "text": MINI_APP_BUTTON, "web_app": {"url": f"{site_url}/uz"}}


def setup_menu_button(client):
    button = menu_button()
    if button:
        client.call("setChatMenuButton", menu_button=button)
    return button is not None
