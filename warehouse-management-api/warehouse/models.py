from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator, RegexValidator
from django.db import models
from django.db.models import Q


class WarehouseLocation(models.Model):
    class LocationType(models.TextChoices):
        TRANSFER = "TRANSFER", "Transfer"
        STORAGE = "STORAGE", "Storage"

    location_code = models.CharField(
        max_length=8,
        unique=True,
        validators=[RegexValidator(r"^[A-E][1-5]$", "Location code must be A1 through E5.")],
    )
    location_type = models.CharField(max_length=16, choices=LocationType.choices)
    is_occupied = models.BooleanField(default=False)

    class Meta:
        ordering = ["location_code"]
        indexes = [
            models.Index(fields=["location_type"]),
            models.Index(fields=["is_occupied"]),
        ]

    def __str__(self) -> str:
        return self.location_code

    @property
    def is_transfer_point(self) -> bool:
        return (
            self.location_code == settings.TRANSFER_LOCATION_CODE
            or self.location_type == self.LocationType.TRANSFER
        )


class Pallet(models.Model):
    pallet_number = models.CharField(max_length=64, unique=True)
    barcode = models.CharField(max_length=64, unique=True)
    product_name = models.CharField(max_length=255)
    quantity = models.PositiveIntegerField(validators=[MinValueValidator(1)])
    location = models.ForeignKey(
        WarehouseLocation,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="pallets",
    )
    loaded_at = models.DateTimeField(auto_now_add=True)
    unloaded_at = models.DateTimeField(null=True, blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["-loaded_at"]
        indexes = [
            models.Index(fields=["is_active"]),
            models.Index(fields=["location", "is_active"]),
            models.Index(fields=["product_name"]),
        ]
        constraints = [
            models.CheckConstraint(
                condition=Q(quantity__gte=1),
                name="pallet_quantity_positive",
            ),
            models.UniqueConstraint(
                fields=["location"],
                condition=Q(is_active=True) & Q(location__isnull=False),
                name="one_active_pallet_per_location",
            ),
        ]

    def __str__(self) -> str:
        return self.pallet_number


class OccupancyHistory(models.Model):
    date = models.DateField(unique=True)
    occupied_count = models.PositiveIntegerField()
    free_count = models.PositiveIntegerField()

    class Meta:
        ordering = ["date"]
        verbose_name_plural = "occupancy histories"
        constraints = [
            models.CheckConstraint(
                condition=Q(occupied_count__gte=0) & Q(free_count__gte=0),
                name="occupancy_counts_non_negative",
            ),
        ]

    def __str__(self) -> str:
        return str(self.date)


class Shuttle(models.Model):
    class Status(models.TextChoices):
        IDLE = "IDLE", "Idle"
        MOVING = "MOVING", "Moving"
        CHARGING = "CHARGING", "Charging"
        OFFLINE = "OFFLINE", "Offline"

    shuttle_identifier = models.CharField(max_length=64, unique=True)
    status = models.CharField(max_length=16, choices=Status.choices, default=Status.IDLE)
    battery_percentage = models.PositiveSmallIntegerField(
        validators=[MinValueValidator(0), MaxValueValidator(100)]
    )

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=Q(battery_percentage__gte=0) & Q(battery_percentage__lte=100),
                name="shuttle_battery_range",
            ),
        ]

    def __str__(self) -> str:
        return self.shuttle_identifier
