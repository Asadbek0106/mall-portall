"""Store search for the bot: a Python port of frontend/lib/search.ts, so the bot and the site find the same
stores for the same words (Latin and Cyrillic Uzbek, Russian, small typos). bot/tests.py repeats the cases
of frontend/lib/search.test.ts."""
import re
import unicodedata

# Every apostrophe-like character people type in Uzbek: ' ` ´ ‘ ’ ʻ ʼ
APOSTROPHES = re.compile("['`´‘’ʻʼ]")

CYR = {
    "а": "a", "б": "b", "в": "v", "г": "g", "д": "d", "е": "e", "ё": "yo", "ж": "j", "з": "z", "и": "i",
    "й": "y", "к": "k", "л": "l", "м": "m", "н": "n", "о": "o", "п": "p", "р": "r", "с": "s", "т": "t",
    "у": "u", "ф": "f", "х": "x", "ц": "ts", "ч": "ch", "ш": "sh", "щ": "sh", "ъ": "", "ь": "", "ы": "i",
    "э": "e", "ю": "yu", "я": "ya", "ў": "o", "қ": "q", "ғ": "g", "ҳ": "h",
}
CYRILLIC = re.compile("[Ѐ-ӿ]")
TOKEN_SPLIT = re.compile(r"[\W_]+", re.UNICODE)


def normalize(text):
    text = unicodedata.normalize("NFKC", text).lower()
    text = APOSTROPHES.sub("", text)
    return re.sub(r"\s+", " ", text).strip()


def cyrillic_to_latin(word):
    if not CYRILLIC.search(word):
        return None
    return "".join(CYR.get(ch, ch) for ch in word)


def edit_distance(a, b):
    """Optimal string alignment: a swap of two neighbouring letters counts as one edit."""
    d = [[i] + [0] * len(b) for i in range(len(a) + 1)]
    for j in range(1, len(b) + 1):
        d[0][j] = j
    for i in range(1, len(a) + 1):
        for j in range(1, len(b) + 1):
            cost = 0 if a[i - 1] == b[j - 1] else 1
            d[i][j] = min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost)
            if i > 1 and j > 1 and a[i - 1] == b[j - 2] and a[i - 2] == b[j - 1]:
                d[i][j] = min(d[i][j], d[i - 2][j - 2] + 1)
    return d[len(a)][len(b)]


def allowed_typos(word):
    return 0 if len(word) < 4 else 1 if len(word) < 8 else 2


def nearly_contains(tokens, word):
    limit = allowed_typos(word)
    if limit == 0:
        return False
    for token in tokens:
        if abs(len(token) - len(word)) <= limit and edit_distance(token, word) <= limit:
            return True
        if len(token) > len(word) and edit_distance(token[: len(word)], word) <= limit:
            return True
    return False


def store_text(store):
    """Name, goods (uz+ru) and category names (uz+ru): the same fields the site searches."""
    parts = [store.name, store.product_types_uz or "", store.product_types_ru or ""]
    for category in store.categories.all():
        parts += [category.name_uz or "", category.name_ru or ""]
    return normalize(" ".join(parts))


def search_stores(stores, query):
    """Returns (stores, approximate). Every query word must match; typos only when nothing matches exactly."""
    words = [w for w in normalize(query).split(" ") if w]
    candidates = []
    for store in stores:
        text = store_text(store)
        candidates.append((store, text, [t for t in TOKEN_SPLIT.split(text) if t]))
    if not words:
        return [c[0] for c in candidates], False
    variants = [[v for v in (w, cyrillic_to_latin(w)) if v] for w in words]
    exact = [c for c in candidates if all(any(v in c[1] for v in vs) for vs in variants)]
    if exact:
        return [c[0] for c in exact], False
    near = [
        c for c in candidates if all(any(v in c[1] or nearly_contains(c[2], v) for v in vs) for vs in variants)
    ]
    return [c[0] for c in near], bool(near)
