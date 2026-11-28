from datetime import timedelta

from django.conf import settings
from django.db.models import Prefetch
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsActiveAuthenticated, IsAdminOrAuditor, IsAdminOrTechnician
from warehouse.models import OccupancyHistory, Pallet, Shuttle, WarehouseLocation
from warehouse.serializers import (
    LoadPalletSerializer,
    OccupancyHistorySerializer,
    PalletSerializer,
    ShuttleSerializer,
    UnloadPalletSerializer,
    WarehouseLocationSerializer,
)
from warehouse.services import load_pallet, unload_pallet


def _storage_queryset():
    return WarehouseLocation.objects.filter(location_type=WarehouseLocation.LocationType.STORAGE)


def _occupancy_counts():
    storage = _storage_queryset()
    occupied = storage.filter(is_occupied=True).count()
    total = settings.STORAGE_LOCATION_COUNT
    free = total - occupied
    percentage = round((occupied / total) * 100, 2) if total else 0.0
    return occupied, free, percentage


class WarehouseMapView(APIView):
    permission_classes = [IsActiveAuthenticated]

    def get(self, request):
        locations = WarehouseLocation.objects.prefetch_related(
            Prefetch("pallets", queryset=Pallet.objects.filter(is_active=True))
        ).all()
        occupied, free, percentage = _occupancy_counts()
        return Response(
            {
                "total_locations": settings.TOTAL_LOCATION_COUNT,
                "storage_locations": settings.STORAGE_LOCATION_COUNT,
                "transfer_location": settings.TRANSFER_LOCATION_CODE,
                "occupied_count": occupied,
                "free_count": free,
                "occupancy_percentage": percentage,
                "locations": WarehouseLocationSerializer(locations, many=True).data,
            }
        )


class LocationDetailView(APIView):
    permission_classes = [IsActiveAuthenticated]

    def get(self, request, location_code):
        location = get_object_or_404(
            WarehouseLocation.objects.prefetch_related(
                Prefetch("pallets", queryset=Pallet.objects.filter(is_active=True))
            ),
            location_code=location_code.upper(),
        )
        return Response(WarehouseLocationSerializer(location).data)


class PalletListView(generics.ListAPIView):
    permission_classes = [IsActiveAuthenticated]
    serializer_class = PalletSerializer
    queryset = Pallet.objects.select_related("location").all()


class LoadPalletView(APIView):
    permission_classes = [IsAdminOrTechnician]

    def post(self, request):
        serializer = LoadPalletSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        pallet = load_pallet(serializer.validated_data)
        return Response(PalletSerializer(pallet).data, status=status.HTTP_201_CREATED)


class UnloadPalletView(APIView):
    permission_classes = [IsAdminOrTechnician]

    def post(self, request):
        serializer = UnloadPalletSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        pallet = unload_pallet(serializer.validated_data["location_code"])
        return Response(PalletSerializer(pallet).data, status=status.HTTP_200_OK)


class ShuttleView(APIView):
    permission_classes = [IsActiveAuthenticated]

    def get(self, request):
        shuttle = Shuttle.objects.order_by("id").first()
        if shuttle is None:
            return Response({"detail": "Shuttle is not initialized."}, status=status.HTTP_404_NOT_FOUND)
        return Response(ShuttleSerializer(shuttle).data)


class DashboardSummaryView(APIView):
    permission_classes = [IsAdminOrAuditor]

    def get(self, request):
        occupied, free, percentage = _occupancy_counts()
        pallets = Pallet.objects.select_related("location").filter(is_active=True)
        return Response(
            {
                "total_storage_locations": settings.STORAGE_LOCATION_COUNT,
                "occupied_count": occupied,
                "free_count": free,
                "occupancy_percentage": percentage,
                "pallets": PalletSerializer(pallets, many=True).data,
                "snapshot_note": (
                    "These counts are the live warehouse state. Daily occupancy history is a "
                    "separate sampled time series and is not rewritten on every load or unload."
                ),
            }
        )


class DashboardHistoryView(APIView):
    permission_classes = [IsAdminOrAuditor]

    def get(self, request):
        today = timezone.localdate()
        start = today - timedelta(days=6)
        history = OccupancyHistory.objects.filter(date__gte=start, date__lte=today)
        occupied, free, percentage = _occupancy_counts()
        return Response(
            {
                "start_date": start,
                "end_date": today,
                "current_occupied_count": occupied,
                "current_free_count": free,
                "current_occupancy_percentage": percentage,
                "history": OccupancyHistorySerializer(history, many=True).data,
                "snapshot_definition": (
                    "Each OccupancyHistory row is one daily sample for the 24 storage locations. "
                    "seed_demo writes reproducible synthetic samples for the previous six days "
                    "and a snapshot of live occupancy for today. Load and unload change live "
                    "counts immediately; historical rows stay as recorded samples until seed_demo "
                    "refreshes today's snapshot."
                ),
            }
        )
