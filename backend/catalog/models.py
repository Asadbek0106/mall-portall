from django.db import models

from .validators import phone_number, telegram_username, zone_code


class Building(models.Model):
    """One block of the mall (Navroʻz, Chinor, ...). `code` is the letter used in zone codes and plan files: B-2-03, B-2.svg."""

    code = models.CharField("Kod", max_length=4, unique=True, help_text="Lotin harfi, masalan B")
    name = models.CharField("Nomi", max_length=60)  # translated
    sort_order = models.PositiveSmallIntegerField("Tartib", default=0)

    class Meta:
        ordering = ["sort_order", "code"]
        verbose_name = "Bino"
        verbose_name_plural = "Binolar"

    def __str__(self):
        return self.name


class Floor(models.Model):
    building = models.ForeignKey(
        Building, on_delete=models.CASCADE, null=True, related_name="floors", verbose_name="Bino"
    )
    number = models.PositiveSmallIntegerField("Qavat raqami")
    name = models.CharField("Nomi", max_length=50)  # translated (uz/ru), see translation.py
    svg_file = models.CharField(
        "SVG fayl", max_length=100, help_text="frontend/public/maps/ ichidagi fayl nomi, masalan floor-1.svg"
    )
    # A plan uploaded in the staff panel (cleaned by adminapi/uploads.py). Empty = the file above is used.
    plan = models.FileField("Yuklangan reja (SVG)", upload_to="plans/", null=True, blank=True)

    class Meta:
        ordering = ["building__sort_order", "number"]
        constraints = [models.UniqueConstraint(fields=["building", "number"], name="unique_floor_per_building")]
        verbose_name = "Qavat"
        verbose_name_plural = "Qavatlar"

    def __str__(self):
        return f"{self.building}, {self.number}-qavat" if self.building_id else f"{self.number}-qavat"


class Zone(models.Model):
    """One place on a floor plan. `code` must equal the id of the shape in the floor's SVG."""

    floor = models.ForeignKey(Floor, on_delete=models.CASCADE, related_name="zones", verbose_name="Qavat")
    code = models.CharField("Kod", max_length=20, unique=True, validators=[zone_code])

    class Meta:
        ordering = ["floor__building__sort_order", "floor__number", "code"]
        verbose_name = "Zona"
        verbose_name_plural = "Zonalar"

    def __str__(self):
        return self.code


class Category(models.Model):
    slug = models.SlugField("Slug", unique=True)
    name = models.CharField("Nomi", max_length=60)  # translated
    sort_order = models.PositiveSmallIntegerField("Tartib", default=0)

    class Meta:
        ordering = ["sort_order", "slug"]
        verbose_name = "Kategoriya"
        verbose_name_plural = "Kategoriyalar"

    def __str__(self):
        return self.name


class StoreQuerySet(models.QuerySet):
    def published(self):
        return self.filter(is_published=True)


class Store(models.Model):
    slug = models.SlugField("Slug", unique=True)
    # Brand names are the same in both languages, so the name is not translated.
    name = models.CharField("Nomi", max_length=100)
    description = models.TextField("Tavsif", blank=True)  # translated
    product_types = models.CharField("Tovar turlari", max_length=200, blank=True)  # translated
    working_hours = models.CharField("Ish vaqti", max_length=100, blank=True)  # translated
    categories = models.ManyToManyField(Category, related_name="stores", verbose_name="Kategoriyalar")
    zone = models.OneToOneField(
        Zone,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="store",
        verbose_name="Zona",
        help_text="Bo'sh bo'lsa, do'kon ro'yxatda ko'rinadi, lekin xaritada belgilanmaydi.",
    )
    phone = models.CharField("Telefon", max_length=25, blank=True, validators=[phone_number])
    telegram = models.CharField("Telegram username", max_length=32, blank=True, validators=[telegram_username])
    photo_url = models.CharField("Rasm manzili", max_length=300, blank=True)
    is_published = models.BooleanField("Saytda ko'rinadi", default=False)
    # Set only by `manage.py seed_demo` (PRD A9: invented data is labelled DEMO in the staff panel). Not editable:
    # an edited demo record is still invented. Real data entered in the panel stays False.
    is_demo = models.BooleanField("Demo (oʻylab topilgan)", default=False, editable=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    objects = StoreQuerySet.as_manager()

    class Meta:
        ordering = ["name"]
        verbose_name = "Do'kon"
        verbose_name_plural = "Do'konlar"

    def __str__(self):
        return self.name


class StorePhoto(models.Model):
    """Photos uploaded in the staff panel (task: "rasmlar"). Store.photo_url stays for the existing site."""

    store = models.ForeignKey(Store, on_delete=models.CASCADE, related_name="photos", verbose_name="Do'kon")
    image = models.ImageField("Rasm", upload_to="stores/")
    sort_order = models.PositiveSmallIntegerField("Tartib", default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["sort_order", "id"]
        verbose_name = "Do'kon rasmi"
        verbose_name_plural = "Do'kon rasmlari"

    def __str__(self):
        return f"{self.store.name}: {self.image.name}"


class ProductQuerySet(models.QuerySet):
    def published(self):
        return self.filter(is_published=True, store__is_published=True)


class Product(models.Model):
    """A shop's product, added by the tenant through the Telegram bot (TZ 4, 5).

    A new product is public only after an admin approves it (PRD U8). The price is the shop's own:
    a tenant's price change takes effect at once (PRD U9, developer's rule).
    """

    store = models.ForeignKey(Store, on_delete=models.CASCADE, related_name="products", verbose_name="Do'kon")
    name = models.CharField("Nomi", max_length=120)
    price = models.PositiveIntegerField("Narxi (so'm)", null=True, blank=True, help_text="Bo'sh = narx ko'rsatilmaydi")
    in_stock = models.BooleanField("Mavjud", default=True)
    is_published = models.BooleanField("Ko'rinadi", default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    objects = ProductQuerySet.as_manager()

    class Meta:
        ordering = ["store__name", "name"]
        verbose_name = "Mahsulot"
        verbose_name_plural = "Mahsulotlar"

    def __str__(self):
        return f"{self.store.name}: {self.name}"
