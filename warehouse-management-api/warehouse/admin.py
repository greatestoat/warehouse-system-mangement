from django.contrib import admin

from warehouse.models import OccupancyHistory, Pallet, Shuttle, WarehouseLocation


@admin.register(WarehouseLocation)
class WarehouseLocationAdmin(admin.ModelAdmin):
    list_display = ("location_code", "location_type", "is_occupied")
    list_filter = ("location_type", "is_occupied")


@admin.register(Pallet)
class PalletAdmin(admin.ModelAdmin):
    list_display = ("pallet_number", "barcode", "product_name", "quantity", "location", "is_active")
    list_filter = ("is_active",)
    search_fields = ("pallet_number", "barcode", "product_name")


@admin.register(OccupancyHistory)
class OccupancyHistoryAdmin(admin.ModelAdmin):
    list_display = ("date", "occupied_count", "free_count")


@admin.register(Shuttle)
class ShuttleAdmin(admin.ModelAdmin):
    list_display = ("shuttle_identifier", "status", "battery_percentage")
