from django.http import Http404
from drf_spectacular.utils import extend_schema
from rest_framework.generics import ListAPIView
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import HomeBanner, MallInfo
from .serializers import HomeBannerSerializer, MallInfoSerializer


class MallInfoView(APIView):
    @extend_schema(tags=["mall"], responses={200: MallInfoSerializer}, summary="Mall address, hours and contacts")
    def get(self, request):
        info = MallInfo.load()
        if info is None:
            raise Http404("Mall info is not filled in yet.")
        return Response(MallInfoSerializer(info).data)


class HomeBannerList(ListAPIView):
    """Home page banners from the staff panel (TZ 3 "bosh sahifa: banner"): only the ones showing now."""

    serializer_class = HomeBannerSerializer
    pagination_class = None

    @extend_schema(tags=["mall"], summary="Home page banners showing now")
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)

    def get_queryset(self):
        return HomeBanner.objects.showing()
