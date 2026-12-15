from modeltranslation.translator import TranslationOptions, register

from .models import MallInfo


@register(MallInfo)
class MallInfoTranslation(TranslationOptions):
    fields = ("address", "working_hours")
