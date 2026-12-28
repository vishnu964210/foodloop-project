from datetime import timedelta
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.test import TestCase
from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APIClient

from donations.models import DonationRequest, DonationStatusHistory, FoodDonation
from donations.utils import haversine_km
from ngos.models import NGOProfile
from notifications.models import Notification
from restaurants.models import RestaurantProfile

User = get_user_model()


class FoodLoopAPITests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.now = timezone.now()

        # Users
        self.admin = User.objects.create_superuser(
            email="admin@test.com", password="StrongPassword123!", full_name="Admin User"
        )
        self.rest_user = User.objects.create_user(
            email="rest@test.com", password="StrongPassword123!", role="RESTAURANT", full_name="Rest Owner"
        )
        self.other_rest_user = User.objects.create_user(
            email="other@test.com", password="StrongPassword123!", role="RESTAURANT", full_name="Other Owner"
        )
        self.ngo_user = User.objects.create_user(
            email="ngo@test.com", password="StrongPassword123!", role="NGO", full_name="NGO Coord"
        )
        self.ngo2_user = User.objects.create_user(
            email="ngo2@test.com", password="StrongPassword123!", role="NGO", full_name="NGO Two"
        )

        # Profiles (Bengaluru coordinates)
        self.restaurant = RestaurantProfile.objects.create(
            user=self.rest_user,
            name="Fresh Table",
            address="1 MG Road",
            city="Bengaluru",
            phone="1111111111",
            latitude=Decimal("12.975600"),
            longitude=Decimal("77.606600"),
        )
        self.other_restaurant = RestaurantProfile.objects.create(
            user=self.other_rest_user,
            name="Far Away Diner",
            address="100 Mysore Road",
            city="Mysuru",
            phone="2222222222",
            latitude=Decimal("12.295800"),
            longitude=Decimal("76.639400"),
        )
        self.ngo = NGOProfile.objects.create(
            user=self.ngo_user,
            organization_name="City Hope",
            address="5 Shivajinagar",
            city="Bengaluru",
            phone="3333333333",
            latitude=Decimal("12.985700"),
            longitude=Decimal("77.605700"),
            service_radius_km=25,
        )
        self.ngo2 = NGOProfile.objects.create(
            user=self.ngo2_user,
            organization_name="Second Harvest",
            address="8 Indiranagar",
            city="Bengaluru",
            phone="4444444444",
            latitude=Decimal("12.978400"),
            longitude=Decimal("77.640800"),
            service_radius_km=25,
        )

    def _create_donation(self, restaurant=None, qty="20.00", hours_until_expiry=6):
        rest = restaurant or self.restaurant
        return FoodDonation.objects.create(
            restaurant=rest,
            food_name="Rice & Curry",
            category=FoodDonation.Category.COOKED_MEALS,
            description="Fresh trays",
            total_quantity=Decimal(qty),
            available_quantity=Decimal(qty),
            unit=FoodDonation.Unit.MEALS,
            preparation_time=self.now - timedelta(hours=1),
            expiry_time=self.now + timedelta(hours=hours_until_expiry),
            pickup_start_time=self.now,
            pickup_end_time=self.now + timedelta(hours=max(1, hours_until_expiry - 1)),
            pickup_address=rest.address,
            latitude=rest.latitude,
            longitude=rest.longitude,
        )

    def test_register_and_login_flow(self):
        reg_resp = self.client.post(
            reverse("auth-register"),
            {
                "email": "newngo@test.com",
                "full_name": "New NGO",
                "phone": "9999999999",
                "role": "NGO",
                "password": "SafePassword99!",
                "confirm_password": "SafePassword99!",
                "organization_name": "Helping Hands",
                "address": "10 Main St",
                "city": "Bengaluru",
                "latitude": "12.971600",
                "longitude": "77.594600",
            },
            format="json",
        )
        self.assertEqual(reg_resp.status_code, status.HTTP_201_CREATED)
        self.assertIn("access", reg_resp.data)
        self.assertEqual(reg_resp.data["user"]["role"], "NGO")
        self.assertIsNotNone(reg_resp.data["user"]["ngo_profile"])

        # Cannot self-register as ADMIN
        bad_reg = self.client.post(
            reverse("auth-register"),
            {
                "email": "hacker@test.com",
                "full_name": "Bad Actor",
                "role": "ADMIN",
                "password": "SafePassword99!",
                "confirm_password": "SafePassword99!",
            },
            format="json",
        )
        self.assertEqual(bad_reg.status_code, status.HTTP_400_BAD_REQUEST)

        # Login with email
        login_resp = self.client.post(
            reverse("auth-login"),
            {"email": "newngo@test.com", "password": "SafePassword99!"},
            format="json",
        )
        self.assertEqual(login_resp.status_code, status.HTTP_200_OK)
        self.assertIn("refresh", login_resp.data)

    def test_role_based_permissions(self):
        # NGO cannot create donation
        self.client.force_authenticate(user=self.ngo_user)
        resp = self.client.post(
            reverse("donation-list-create"),
            {"food_name": "Bread"},
            format="json",
        )
        self.assertEqual(resp.status_code, status.HTTP_403_FORBIDDEN)

        # NGO cannot access admin dashboard
        admin_resp = self.client.get(reverse("admin-dashboard"))
        self.assertEqual(admin_resp.status_code, status.HTTP_403_FORBIDDEN)

        # Admin can access admin dashboard
        self.client.force_authenticate(user=self.admin)
        ok_resp = self.client.get(reverse("admin-dashboard"))
        self.assertEqual(ok_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(ok_resp.data["stats"]["total_restaurants"], 2)

    def test_donation_creation_and_quantity_validation(self):
        self.client.force_authenticate(user=self.rest_user)
        payload = {
            "food_name": "Pasta Trays",
            "category": "COOKED_MEALS",
            "description": "Warm pasta",
            "total_quantity": "15.00",
            "unit": "MEALS",
            "preparation_time": (self.now - timedelta(hours=1)).isoformat(),
            "expiry_time": (self.now + timedelta(hours=5)).isoformat(),
            "pickup_start_time": self.now.isoformat(),
            "pickup_end_time": (self.now + timedelta(hours=4)).isoformat(),
            "pickup_address": "1 MG Road",
            "latitude": "12.975600",
            "longitude": "77.606600",
        }
        resp = self.client.post(reverse("donation-list-create"), payload, format="json")
        self.assertEqual(resp.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Decimal(resp.data["available_quantity"]), Decimal("15.00"))

        # Zero / negative quantity rejected
        bad_payload = dict(payload, total_quantity="0.00")
        bad_resp = self.client.post(reverse("donation-list-create"), bad_payload, format="json")
        self.assertEqual(bad_resp.status_code, status.HTTP_400_BAD_REQUEST)

    def test_ngo_request_quantity_and_expiry_restrictions(self):
        donation = self._create_donation(qty="10.00", hours_until_expiry=5)
        self.client.force_authenticate(user=self.ngo_user)

        # Request exceeding available quantity rejected
        over_resp = self.client.post(
            reverse("request-list-create"),
            {
                "donation": donation.id,
                "requested_quantity": "15.00",
                "intended_pickup_time": (self.now + timedelta(hours=2)).isoformat(),
            },
            format="json",
        )
        self.assertEqual(over_resp.status_code, status.HTTP_400_BAD_REQUEST)

        # Expired donation cannot be requested
        expired = self._create_donation(qty="10.00", hours_until_expiry=-1)
        exp_resp = self.client.post(
            reverse("request-list-create"),
            {
                "donation": expired.id,
                "requested_quantity": "5.00",
                "intended_pickup_time": (self.now + timedelta(hours=1)).isoformat(),
            },
            format="json",
        )
        self.assertEqual(exp_resp.status_code, status.HTTP_400_BAD_REQUEST)

    def test_approval_prevents_over_allocation_and_runs_full_workflow(self):
        donation = self._create_donation(qty="15.00", hours_until_expiry=8)

        # Two NGOs request 10 each against 15 available
        self.client.force_authenticate(user=self.ngo_user)
        r1 = self.client.post(
            reverse("request-list-create"),
            {
                "donation": donation.id,
                "requested_quantity": "10.00",
                "intended_pickup_time": (self.now + timedelta(hours=2)).isoformat(),
            },
            format="json",
        )
        self.assertEqual(r1.status_code, status.HTTP_201_CREATED)

        self.client.force_authenticate(user=self.ngo2_user)
        r2 = self.client.post(
            reverse("request-list-create"),
            {
                "donation": donation.id,
                "requested_quantity": "10.00",
                "intended_pickup_time": (self.now + timedelta(hours=3)).isoformat(),
            },
            format="json",
        )
        self.assertEqual(r2.status_code, status.HTTP_201_CREATED)

        # Other restaurant cannot approve
        self.client.force_authenticate(user=self.other_rest_user)
        forbid = self.client.post(reverse("request-approve", kwargs={"pk": r1.data["id"]}))
        self.assertEqual(forbid.status_code, status.HTTP_403_FORBIDDEN)

        # Owning restaurant approves r1 -> available drops to 5, r2 auto-rejected
        self.client.force_authenticate(user=self.rest_user)
        approve = self.client.post(reverse("request-approve", kwargs={"pk": r1.data["id"]}))
        self.assertEqual(approve.status_code, status.HTTP_200_OK)
        self.assertEqual(approve.data["status"], "APPROVED")

        donation.refresh_from_db()
        self.assertEqual(donation.available_quantity, Decimal("5.00"))
        req2 = DonationRequest.objects.get(pk=r2.data["id"])
        self.assertEqual(req2.status, DonationRequest.Status.REJECTED)

        # Pickup confirmation by NGO -> PICKED_UP
        self.client.force_authenticate(user=self.ngo_user)
        pickup = self.client.post(reverse("request-pickup", kwargs={"pk": r1.data["id"]}))
        self.assertEqual(pickup.status_code, status.HTTP_200_OK)
        self.assertEqual(pickup.data["status"], "PICKED_UP")

        # Complete -> COMPLETED
        complete = self.client.post(reverse("request-complete", kwargs={"pk": r1.data["id"]}))
        self.assertEqual(complete.status_code, status.HTTP_200_OK)
        self.assertEqual(complete.data["status"], "COMPLETED")

        # History & notifications recorded
        self.assertTrue(DonationStatusHistory.objects.filter(donation=donation).count() >= 4)
        self.assertTrue(Notification.objects.filter(recipient=self.ngo_user).exists())
        self.assertTrue(Notification.objects.filter(recipient=self.rest_user).exists())

    def test_cancel_approved_request_restores_quantity(self):
        donation = self._create_donation(qty="12.00", hours_until_expiry=8)
        self.client.force_authenticate(user=self.ngo_user)
        req = self.client.post(
            reverse("request-list-create"),
            {
                "donation": donation.id,
                "requested_quantity": "8.00",
                "intended_pickup_time": (self.now + timedelta(hours=2)).isoformat(),
            },
            format="json",
        )
        self.client.force_authenticate(user=self.rest_user)
        self.client.post(reverse("request-approve", kwargs={"pk": req.data["id"]}))
        donation.refresh_from_db()
        self.assertEqual(donation.available_quantity, Decimal("4.00"))

        self.client.force_authenticate(user=self.ngo_user)
        cancel = self.client.post(reverse("request-cancel", kwargs={"pk": req.data["id"]}))
        self.assertEqual(cancel.status_code, status.HTTP_200_OK)
        donation.refresh_from_db()
        self.assertEqual(donation.available_quantity, Decimal("12.00"))

    def test_haversine_location_matching(self):
        near = self._create_donation(restaurant=self.restaurant, qty="10.00", hours_until_expiry=5)
        self._create_donation(restaurant=self.other_restaurant, qty="10.00", hours_until_expiry=5)
        self._create_donation(restaurant=self.restaurant, qty="10.00", hours_until_expiry=-2)  # expired

        # Direct formula sanity check (~1.1 km between MG Road and Shivajinagar)
        dist = haversine_km(12.9756, 77.6066, 12.9857, 77.6057)
        self.assertTrue(0.5 < dist < 2.5)

        self.client.force_authenticate(user=self.ngo_user)
        resp = self.client.get(reverse("donation-nearby"), {"radius": 15})
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertEqual(resp.data["count"], 1)
        self.assertEqual(resp.data["results"][0]["id"], near.id)
        self.assertIsNotNone(resp.data["results"][0]["distance_km"])
