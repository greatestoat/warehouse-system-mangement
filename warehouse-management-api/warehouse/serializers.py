from django.conf import settings
from rest_framework import serializers

from warehouse.models import OccupancyHistory, Pallet, Shuttle, WarehouseLocation


class PalletSerializer(serializers.ModelSerializer):
    location_code = serializers.CharField(source="location.location_code", read_only=True, default=None)

    class Meta:
        model = Pallet
        fields = (
            "id",
            "pallet_number",
            "barcode",
            "product_name",
            "quantity",
            "location",
            "location_code",
            "loaded_at",
            "unloaded_at",
            "is_active",
        )
        read_only_fields = fields


class WarehouseLocationSerializer(serializers.ModelSerializer):
    pallet = serializers.SerializerMethodField()

    class Meta:
        model = WarehouseLocation
        fields = ("location_code", "location_type", "is_occupied", "pallet")

    def get_pallet(self, obj):
        pallet = getattr(obj, "active_pallet", None)
        if pallet is None:
            pallet = next((item for item in obj.pallets.all() if item.is_active), None)
        if pallet is None:
            return None
        return PalletSerializer(pallet).data


class LoadPalletSerializer(serializers.Serializer):
    pallet_number = serializers.CharField(max_length=64)
    barcode = serializers.CharField(max_length=64)
    product_name = serializers.CharField(max_length=255)
    quantity = serializers.IntegerField(min_value=1)
    destination = serializers.CharField(max_length=8)

    def validate_pallet_number(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError("Pallet number is required.")
        if Pallet.objects.filter(pallet_number=value).exists():
            raise serializers.ValidationError("Pallet number must be unique.")
        return value

    def validate_barcode(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError("Barcode is required.")
        if Pallet.objects.filter(barcode=value).exists():
            raise serializers.ValidationError("Barcode must be unique.")
        return value

    def validate_product_name(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError("Product name is required.")
        return value

    def validate_destination(self, value):
        value = value.strip().upper()
        if value == settings.TRANSFER_LOCATION_CODE:
            raise serializers.ValidationError(
                f"{settings.TRANSFER_LOCATION_CODE} is a transfer point and cannot be used as a storage destination."
            )
        try:
            location = WarehouseLocation.objects.get(location_code=value)
        except WarehouseLocation.DoesNotExist:
            raise serializers.ValidationError("Destination location does not exist.")
        if location.location_type != WarehouseLocation.LocationType.STORAGE:
            raise serializers.ValidationError("Destination must be a storage location.")
        self.context["destination_location"] = location
        return value


class UnloadPalletSerializer(serializers.Serializer):
    location_code = serializers.CharField(max_length=8)

    def validate_location_code(self, value):
        value = value.strip().upper()
        if value == settings.TRANSFER_LOCATION_CODE:
            raise serializers.ValidationError(
                f"{settings.TRANSFER_LOCATION_CODE} is a transfer point and cannot be unloaded as storage."
            )
        try:
            location = WarehouseLocation.objects.get(location_code=value)
        except WarehouseLocation.DoesNotExist:
            raise serializers.ValidationError("Location does not exist.")
        if location.location_type != WarehouseLocation.LocationType.STORAGE:
            raise serializers.ValidationError("Location must be a storage location.")
        self.context["unload_location"] = location
        return value


class OccupancyHistorySerializer(serializers.ModelSerializer):
    occupancy_percentage = serializers.SerializerMethodField()

    class Meta:
        model = OccupancyHistory
        fields = ("date", "occupied_count", "free_count", "occupancy_percentage")

    def get_occupancy_percentage(self, obj):
        total = obj.occupied_count + obj.free_count
        if total == 0:
            return 0.0
        return round((obj.occupied_count / total) * 100, 2)


class ShuttleSerializer(serializers.ModelSerializer):
    class Meta:
        model = Shuttle
        fields = ("shuttle_identifier", "status", "battery_percentage")
