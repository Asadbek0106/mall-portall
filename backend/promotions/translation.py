from modeltranslation.translator import TranslationOptions, register

from .models import Promotion


@register(Promotion)
class PromotionTranslation(TranslationOptions):
    fields = ("title", "conditions")
