from modeltranslation.translator import TranslationOptions, register

from .models import HomeBanner, MallInfo


@register(MallInfo)
class MallInfoTranslation(TranslationOptions):
    fields = ("address", "working_hours", "about", "privacy")


@register(HomeBanner)
class HomeBannerTranslation(TranslationOptions):
    fields = ("title",)
