from modeltranslation.translator import TranslationOptions, register

from .models import Building, Category, Floor, Store


@register(Building)
class BuildingTranslation(TranslationOptions):
    fields = ("name",)


@register(Floor)
class FloorTranslation(TranslationOptions):
    fields = ("name",)


@register(Category)
class CategoryTranslation(TranslationOptions):
    fields = ("name",)


@register(Store)
class StoreTranslation(TranslationOptions):
    fields = ("description", "product_types", "working_hours")
