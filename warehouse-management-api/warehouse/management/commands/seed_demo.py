import os
from datetime import timedelta

from django.conf import settings
from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from accounts.models import User
from warehouse.models import OccupancyHistory, Pallet, Shuttle, WarehouseLocation

ROWS = "ABCDE"
COLUMNS = range(1, 6)

DEMO_PALLETS = [
    {
        "pallet_number": "PLT-1001",
        "barcode": "BC-1001",
        "product_name": "Steel Bolts",
        "quantity": 48,
        "location_code": "B2",
    },
    {
        "pallet_number": "PLT-1002",
        "barcode": "BC-1002",
        "product_name": "Copper Wire",
        "quantity": 20,
        "location_code": "C3",
    },
    {
        "pallet_number": "PLT-1003",
        "barcode": "BC-1003",
        "product_name": "Packing Film",
        "quantity": 15,
        "location_code": "D4",
    },
    {
        "pallet_number": "PLT-1004",
        "barcode": "BC-1004",
        "product_name": "Safety Helmets",
        "quantity": 36,
        "location_code": "E5",
    },
    {
        "pallet_number": "PLT-1005",
        "barcode": "BC-1005",
        "product_name": "Spare Motors",
        "quantity": 8,
        "location_code": "A2",
    },
]

DEMO_USER_SPECS = (
    ("EVAL_ADMIN_USERNAME", "EVAL_ADMIN_PASSWORD", User.Role.ADMIN),
    ("EVAL_AUDITOR_USERNAME", "EVAL_AUDITOR_PASSWORD", User.Role.AUDITOR),
    ("EVAL_TECHNICIAN_USERNAME", "EVAL_TECHNICIAN_PASSWORD", User.Role.TECHNICIAN),
)


class Command(BaseCommand):
    help = "Create repeatable demo warehouse data without removing non-demo records."

    @transaction.atomic
    def handle(self, *args, **options):
        created_locations = self._seed_locations()
        created_pallets = self._seed_pallets()
        self._seed_shuttle()
        self._seed_occupancy_history()
        created_users, updated_users, skipped_users = self._seed_users()

        self.stdout.write(
            self.style.SUCCESS(
                "seed_demo complete: "
                f"{created_locations} locations created, "
                f"{created_pallets} pallets created, "
                f"{created_users} users created, "
                f"{updated_users} users updated, "
                f"{skipped_users} existing users left unchanged."
            )
        )

    def _seed_locations(self) -> int:
        created = 0
        for row in ROWS:
            for column in COLUMNS:
                code = f"{row}{column}"
                location_type = (
                    WarehouseLocation.LocationType.TRANSFER
                    if code == settings.TRANSFER_LOCATION_CODE
                    else WarehouseLocation.LocationType.STORAGE
                )
                location, was_created = WarehouseLocation.objects.get_or_create(
                    location_code=code,
                    defaults={
                        "location_type": location_type,
                        "is_occupied": False,
                    },
                )
                if was_created:
                    created += 1
                elif location.location_type != location_type:
                    location.location_type = location_type
                    location.save(update_fields=["location_type"])
        return created

    def _seed_pallets(self) -> int:
        created = 0
        for spec in DEMO_PALLETS:
            if Pallet.objects.filter(pallet_number=spec["pallet_number"]).exists():
                continue
            if Pallet.objects.filter(barcode=spec["barcode"]).exists():
                self.stdout.write(
                    self.style.WARNING(
                        f"Skipped demo pallet {spec['pallet_number']}: barcode {spec['barcode']} already exists."
                    )
                )
                continue

            location = WarehouseLocation.objects.get(location_code=spec["location_code"])
            if location.is_occupied or Pallet.objects.filter(location=location, is_active=True).exists():
                self.stdout.write(
                    self.style.WARNING(
                        f"Skipped demo pallet {spec['pallet_number']}: {location.location_code} is occupied."
                    )
                )
                continue

            Pallet.objects.create(
                pallet_number=spec["pallet_number"],
                barcode=spec["barcode"],
                product_name=spec["product_name"],
                quantity=spec["quantity"],
                location=location,
                is_active=True,
            )
            location.is_occupied = True
            location.save(update_fields=["is_occupied"])
            created += 1
        return created

    def _seed_shuttle(self) -> None:
        Shuttle.objects.get_or_create(
            shuttle_identifier="SHUTTLE-001",
            defaults={
                "status": Shuttle.Status.IDLE,
                "battery_percentage": 92,
            },
        )

    def _seed_occupancy_history(self) -> None:
        today = timezone.localdate()
        live_occupied = WarehouseLocation.objects.filter(
            location_type=WarehouseLocation.LocationType.STORAGE,
            is_occupied=True,
        ).count()
        storage_total = settings.STORAGE_LOCATION_COUNT

        for days_ago in range(6, 0, -1):
            day = today - timedelta(days=days_ago)
            occupied = 6 + ((day.toordinal() + days_ago) % 9)
            occupied = min(max(occupied, 0), storage_total)
            OccupancyHistory.objects.update_or_create(
                date=day,
                defaults={
                    "occupied_count": occupied,
                    "free_count": storage_total - occupied,
                },
            )

        OccupancyHistory.objects.update_or_create(
            date=today,
            defaults={
                "occupied_count": live_occupied,
                "free_count": storage_total - live_occupied,
            },
        )

    def _seed_users(self) -> tuple[int, int, int]:
        created = 0
        updated = 0
        skipped = 0
        for username_env, password_env, role in DEMO_USER_SPECS:
            username = os.getenv(username_env)
            password = os.getenv(password_env)
            if not username or not password:
                self.stdout.write(
                    self.style.WARNING(
                        f"Skipped {role} demo user: {username_env} and {password_env} must both be set."
                    )
                )
                skipped += 1
                continue

            existing = User.objects.filter(username=username).first()
            if existing:
                existing.role = role
                existing.is_active = True
                existing.set_password(password)
                existing.save()
                # Refresh credentials from the deployment environment on every run.
                updated += 1
                continue

            User.objects.create_user(username=username, password=password, role=role)
            created += 1
        return created, updated, skipped
