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


def split_words(text):
    return [t for t in TOKEN_SPLIT.split(normalize(text)) if t]


def with_latin(words):
    """The words plus the Latin spelling of the Cyrillic ones, so "obuv" finds "Обувь"."""
    return words + [v for v in map(cyrillic_to_latin, words) if v]


def query_words(query):
    """One list of accepted spellings per query word. "oyoq kiyim" (footwear) is one idea in two words, and "kiyim"
    alone means clothes: it becomes "poyabzal", also while "kiyim" is still being typed."""
    result, after_oyoq = [], False
    for word in split_words(query):
        spellings = with_latin([word])
        latin = spellings[-1]
        if after_oyoq and ("kiyim".startswith(latin) or latin.startswith("kiyim")):
            after_oyoq = False
            continue
        after_oyoq = latin == "oyoq"
        result.append(["poyabzal"] if after_oyoq else spellings)
    return result


def store_tokens(store):
    """Words of the name, goods (uz+ru) and category names (uz+ru), and the name written as one word ("bahortech")."""
    parts = [store.name, store.product_types_uz or "", store.product_types_ru or ""]
    for category in store.categories.all():
        parts += [category.name_uz or "", category.name_ru or ""]
    return with_latin(split_words(" ".join(parts)) + ["".join(split_words(store.name))])


def is_near(tokens, words, spellings):
    """The word with small typos. A 3-letter word may have one only next to another word that is written exactly."""
    if any(nearly_contains(tokens, v) for v in spellings):
        return True
    if not any(other is not spellings and any(v in tokens for v in other) for other in words):
        return False
    return any(len(v) == 3 and any(edit_distance(t, v) <= 1 for t in tokens) for v in spellings)


def search_stores(stores, query):
    """Returns (stores, approximate). Every query word must match the start of a word of the store; typos only when
    nothing matches exactly. Stores with more whole-word matches come first, otherwise the given order stays."""
    if not normalize(query):
        return list(stores), False
    words = query_words(query)
    if not words:  # only signs, like "-"
        return [], False
    candidates = [(store, store_tokens(store)) for store in stores]

    def starts(tokens, spellings):
        return any(t.startswith(v) for t in tokens for v in spellings)

    def best_first(found):
        return [c[0] for c in sorted(found, key=lambda c: -sum(any(v in c[1] for v in vs) for vs in words))]

    exact = [c for c in candidates if all(starts(c[1], vs) for vs in words)]
    if exact:
        return best_first(exact), False
    near = [c for c in candidates if all(starts(c[1], vs) or is_near(c[1], words, vs) for vs in words)]
    return best_first(near), bool(near)
