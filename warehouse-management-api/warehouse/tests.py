from datetime import timedelta

from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from accounts.models import User
from warehouse.models import OccupancyHistory, Pallet, Shuttle, WarehouseLocation


class WarehouseApiTests(TestCase):
    def setUp(self):
        self.admin = User.objects.create_user("admin-test", password="Admin-test-password-2026!", role=User.Role.ADMIN)
        self.auditor = User.objects.create_user("auditor-test", password="Auditor-test-password-2026!", role=User.Role.AUDITOR)
        self.technician = User.objects.create_user("technician-test", password="Technician-test-password-2026!", role=User.Role.TECHNICIAN)
        for row in "ABCDE":
            for column in range(1, 6):
                code = f"{row}{column}"
                WarehouseLocation.objects.create(
                    location_code=code,
                    location_type=WarehouseLocation.LocationType.TRANSFER if code == "A1" else WarehouseLocation.LocationType.STORAGE,
                )
        self.client = APIClient()

    def test_health_is_public_and_map_has_25_locations_with_24_storage_bays(self):
        self.assertEqual(self.client.get("/health/").status_code, 200)
        self.client.force_authenticate(self.auditor)
        response = self.client.get("/api/warehouse/map/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["total_locations"], 25)
        self.assertEqual(response.data["storage_locations"], 24)
        self.assertEqual(len(response.data["locations"]), 25)
        self.assertEqual(next(item for item in response.data["locations"] if item["location_code"] == "A1")["location_type"], "TRANSFER")

    def test_load_validation_and_unload_preserve_historical_record(self):
        self.client.force_authenticate(self.technician)
        payload = {"pallet_number": "PLT-TEST-1", "barcode": "BC-TEST-1", "product_name": "Test item", "quantity": 3, "destination": "A1"}
        self.assertEqual(self.client.post("/api/pallets/load/", payload, format="json").status_code, 400)
        payload["destination"] = "B2"
        loaded = self.client.post("/api/pallets/load/", payload, format="json")
        self.assertEqual(loaded.status_code, 201)
        self.assertEqual(self.client.post("/api/pallets/load/", {**payload, "pallet_number": "PLT-TEST-2", "barcode": "BC-TEST-2"}, format="json").status_code, 400)
        self.assertEqual(self.client.post("/api/pallets/load/", {**payload, "destination": "C2"}, format="json").status_code, 400)

        unloaded = self.client.post("/api/pallets/unload/", {"location_code": "B2"}, format="json")
        self.assertEqual(unloaded.status_code, 200)
        pallet = Pallet.objects.get(pallet_number="PLT-TEST-1")
        self.assertFalse(pallet.is_active)
        self.assertIsNone(pallet.location)
        self.assertIsNotNone(pallet.unloaded_at)
        self.assertFalse(WarehouseLocation.objects.get(location_code="B2").is_occupied)
        self.assertEqual(Pallet.objects.count(), 1)
        self.assertEqual(self.client.post("/api/pallets/unload/", {"location_code": "B2"}, format="json").status_code, 400)

    def test_auditor_is_read_only_and_technician_cannot_manage_users(self):
        self.client.force_authenticate(self.auditor)
        body = {"pallet_number": "PLT-FORBIDDEN", "barcode": "BC-FORBIDDEN", "product_name": "No", "quantity": 1, "destination": "B2"}
        self.assertEqual(self.client.post("/api/pallets/load/", body, format="json").status_code, 403)
        self.assertEqual(self.client.post("/api/pallets/unload/", {"location_code": "B2"}, format="json").status_code, 403)
        self.client.force_authenticate(self.technician)
        self.assertEqual(self.client.get("/api/users/").status_code, 403)
        self.assertEqual(self.client.get("/api/dashboard/summary/").status_code, 403)

    def test_admin_can_create_reset_and_deactivate_an_operator(self):
        self.client.force_authenticate(self.admin)
        created = self.client.post("/api/users/", {"username": "new-operator", "password": "New-operator-password-2026!", "role": "TECHNICIAN"}, format="json")
        self.assertEqual(created.status_code, 201)
        user_id = created.data["id"]
        updated = self.client.patch(f"/api/users/{user_id}/", {"password": "Reset-operator-password-2026!"}, format="json")
        self.assertEqual(updated.status_code, 200)
        deactivated = self.client.delete(f"/api/users/{user_id}/")
        self.assertEqual(deactivated.status_code, 200)
        self.assertFalse(User.objects.get(pk=user_id).is_active)
        login = self.client.post("/api/auth/login/", {"username": "new-operator", "password": "Reset-operator-password-2026!"}, format="json")
        self.assertEqual(login.status_code, 401)

    def test_jwt_login_refresh_dashboard_history_and_shuttle(self):
        today = timezone.localdate()
        for days_ago in range(6, -1, -1):
            OccupancyHistory.objects.create(date=today - timedelta(days=days_ago), occupied_count=days_ago, free_count=24 - days_ago)
        Shuttle.objects.create(shuttle_identifier="SHUTTLE-TEST", status=Shuttle.Status.IDLE, battery_percentage=80)

        login = self.client.post("/api/auth/login/", {"username": "admin-test", "password": "Admin-test-password-2026!"}, format="json")
        self.assertEqual(login.status_code, 200)
        refresh = self.client.post("/api/auth/refresh/", {"refresh": login.data["refresh"]}, format="json")
        self.assertEqual(refresh.status_code, 200)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {login.data['access']}")
        history = self.client.get("/api/dashboard/history/")
        self.assertEqual(history.status_code, 200)
        self.assertEqual(len(history.data["history"]), 7)
        shuttle = self.client.get("/api/shuttle/")
        self.assertEqual(shuttle.status_code, 200)
        self.assertEqual(shuttle.data["shuttle_identifier"], "SHUTTLE-TEST")
