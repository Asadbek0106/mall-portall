from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework.generics import ListAPIView

from catalog.serializers import PromotionSerializer

from .models import Promotion


@extend_schema_view(get=extend_schema(tags=["promotions"], summary="Active promotions only (started, not ended, published)"))
class ActivePromotionList(ListAPIView):
    serializer_class = PromotionSerializer
    pagination_class = None

    def get_queryset(self):
        return Promotion.objects.active().select_related("store")
