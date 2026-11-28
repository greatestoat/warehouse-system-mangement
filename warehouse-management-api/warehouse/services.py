from django.conf import settings
from django.db import IntegrityError, transaction
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from warehouse.models import Pallet, WarehouseLocation


def load_pallet(validated_data: dict) -> Pallet:
    destination_code = validated_data["destination"]

    try:
        with transaction.atomic():
            location = (
                WarehouseLocation.objects.select_for_update()
                .get(location_code=destination_code)
            )
            if (
                location.location_code == settings.TRANSFER_LOCATION_CODE
                or location.location_type != WarehouseLocation.LocationType.STORAGE
            ):
                raise ValidationError(
                    {
                        "destination": (
                            f"{settings.TRANSFER_LOCATION_CODE} cannot be used as a storage destination."
                        )
                    }
                )

            occupied = (
                location.is_occupied
                or Pallet.objects.select_for_update()
                .filter(location=location, is_active=True)
                .exists()
            )
            if occupied:
                raise ValidationError({"destination": "Destination location is already occupied."})

            pallet = Pallet.objects.create(
                pallet_number=validated_data["pallet_number"],
                barcode=validated_data["barcode"],
                product_name=validated_data["product_name"],
                quantity=validated_data["quantity"],
                location=location,
                is_active=True,
            )
            location.is_occupied = True
            location.save(update_fields=["is_occupied"])
            return pallet
    except IntegrityError as exc:
        message = str(exc).lower()
        if "pallet_number" in message or "pallet_pallet_number" in message:
            raise ValidationError({"pallet_number": "Pallet number must be unique."}) from exc
        if "barcode" in message:
            raise ValidationError({"barcode": "Barcode must be unique."}) from exc
        if "one_active_pallet_per_location" in message:
            raise ValidationError({"destination": "Destination location is already occupied."}) from exc
        raise ValidationError({"detail": "Unable to load pallet due to a data conflict."}) from exc


def unload_pallet(location_code: str) -> Pallet:
    with transaction.atomic():
        location = (
            WarehouseLocation.objects.select_for_update()
            .get(location_code=location_code)
        )
        if (
            location.location_code == settings.TRANSFER_LOCATION_CODE
            or location.location_type != WarehouseLocation.LocationType.STORAGE
        ):
            raise ValidationError(
                {
                    "location_code": (
                        f"{settings.TRANSFER_LOCATION_CODE} is a transfer point and cannot be unloaded as storage."
                    )
                }
            )

        pallet = (
            Pallet.objects.select_for_update()
            .filter(location=location, is_active=True)
            .first()
        )
        if pallet is None:
            raise ValidationError({"location_code": "Location does not contain an active pallet."})

        pallet.location = None
        pallet.is_active = False
        pallet.unloaded_at = timezone.now()
        pallet.save(update_fields=["location", "is_active", "unloaded_at"])

        location.is_occupied = False
        location.save(update_fields=["is_occupied"])
        return pallet
