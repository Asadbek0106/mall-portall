from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework.generics import ListAPIView, RetrieveAPIView

from .models import Category, Floor, Store
from .serializers import CategorySerializer, FloorSerializer, StoreDetailSerializer, StoreListSerializer

# All public endpoints are read-only (GET) and need no login.
# Unpublished stores never leave the database through these views.


def published_stores():
    return Store.objects.published().select_related("zone__floor__building").prefetch_related("categories", "photos")


@extend_schema_view(get=extend_schema(tags=["map"], summary="Floors with their map zones"))
class FloorList(ListAPIView):
    serializer_class = FloorSerializer
    pagination_class = None
    queryset = Floor.objects.select_related("building").prefetch_related("zones__store")


@extend_schema_view(get=extend_schema(tags=["stores"], summary="Store categories"))
class CategoryList(ListAPIView):
    serializer_class = CategorySerializer
    pagination_class = None
    queryset = Category.objects.all()


@extend_schema_view(get=extend_schema(tags=["stores"], summary="All published stores"))
class StoreList(ListAPIView):
    serializer_class = StoreListSerializer
    pagination_class = None

    def get_queryset(self):
        return published_stores()


@extend_schema_view(get=extend_schema(tags=["stores"], summary="One published store with its active promotions"))
class StoreDetail(RetrieveAPIView):
    serializer_class = StoreDetailSerializer
    lookup_field = "slug"

    def get_queryset(self):
        return published_stores()
