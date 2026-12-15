from django.http import Http404
from drf_spectacular.utils import extend_schema
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import MallInfo
from .serializers import MallInfoSerializer


class MallInfoView(APIView):
    @extend_schema(tags=["mall"], responses={200: MallInfoSerializer}, summary="Mall address, hours and contacts")
    def get(self, request):
        info = MallInfo.load()
        if info is None:
            raise Http404("Mall info is not filled in yet.")
        return Response(MallInfoSerializer(info).data)
