from django.urls import path

from warehouse.views import (
    DashboardHistoryView,
    DashboardSummaryView,
    LoadPalletView,
    LocationDetailView,
    PalletListView,
    ShuttleView,
    UnloadPalletView,
    WarehouseMapView,
)

urlpatterns = [
    path("warehouse/map/", WarehouseMapView.as_view(), name="warehouse-map"),
    path(
        "warehouse/locations/<str:location_code>/",
        LocationDetailView.as_view(),
        name="warehouse-location-detail",
    ),
    path("pallets/load/", LoadPalletView.as_view(), name="pallet-load"),
    path("pallets/unload/", UnloadPalletView.as_view(), name="pallet-unload"),
    path("pallets/", PalletListView.as_view(), name="pallet-list"),
    path("shuttle/", ShuttleView.as_view(), name="shuttle"),
    path("dashboard/summary/", DashboardSummaryView.as_view(), name="dashboard-summary"),
    path("dashboard/history/", DashboardHistoryView.as_view(), name="dashboard-history"),
]
