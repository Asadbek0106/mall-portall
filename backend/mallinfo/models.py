from django.db import models

from catalog.validators import phone_number, telegram_username


class MallInfo(models.Model):
    """Exactly one row: the mall's own contacts. save() always writes pk=1."""

    name = models.CharField("Nomi", max_length=100)
    address = models.CharField("Manzil", max_length=200)  # translated
    working_hours = models.CharField("Ish vaqti", max_length=100)  # translated
    phone = models.CharField("Telefon", max_length=25, blank=True, validators=[phone_number])
    telegram = models.CharField("Telegram username", max_length=32, blank=True, validators=[telegram_username])

    class Meta:
        verbose_name = "Markaz ma'lumoti"
        verbose_name_plural = "Markaz ma'lumoti"

    def __str__(self):
        return self.name

    def save(self, *args, **kwargs):
        self.pk = 1
        super().save(*args, **kwargs)

    @classmethod
    def load(cls):
        return cls.objects.filter(pk=1).first()
