import os
from datetime import timedelta
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from django.utils import timezone

from donations.models import DonationRequest, DonationStatusHistory, FoodDonation
from ngos.models import NGOProfile
from notifications.models import Notification
from restaurants.models import RestaurantProfile

User = get_user_model()


class Command(BaseCommand):
    help = "Seed sample FoodLoop data (restaurants, NGOs, donations, requests, notifications)."

    def handle(self, *args, **options):
        demo_password = os.getenv("SEED_DEMO_PASSWORD", "FoodLoop@2025")
        now = timezone.now()

        # Admin user
        admin_user, created = User.objects.get_or_create(
            email="admin@foodloop.org",
            defaults={
                "full_name": "FoodLoop Administrator",
                "role": User.Role.ADMIN,
                "phone": "+91-80-4000-0001",
                "is_staff": True,
                "is_superuser": True,
                "is_verified": True,
            },
        )
        if created:
            admin_user.set_password(demo_password)
            admin_user.save()

        # Restaurants (Bengaluru coordinates for realistic map demo)
        restaurants_spec = [
            {
                "email": "greenbowl@foodloop.org",
                "full_name": "Aarav Mehta",
                "phone": "+91-98450-11001",
                "name": "Green Bowl Kitchen",
                "description": "Fresh farm-to-table bowls, salads, and wholesome cooked meals.",
                "address": "12 MG Road, Ashok Nagar",
                "city": "Bengaluru",
                "license_number": "FSSAI-BLR-100231",
                "latitude": Decimal("12.975600"),
                "longitude": Decimal("77.606600"),
            },
            {
                "email": "crustcraft@foodloop.org",
                "full_name": "Priya Nair",
                "phone": "+91-98450-11002",
                "name": "CrustCraft Artisan Bakery",
                "description": "Sourdough breads, pastries, and baked goods prepared daily.",
                "address": "48 100 Feet Road, Indiranagar",
                "city": "Bengaluru",
                "license_number": "FSSAI-BLR-200487",
                "latitude": Decimal("12.978400"),
                "longitude": Decimal("77.640800"),
            },
            {
                "email": "spiceroute@foodloop.org",
                "full_name": "Rohan Kulkarni",
                "phone": "+91-98450-11003",
                "name": "Spice Route Bistro",
                "description": "Regional Indian cuisine, catering trays, and buffet surplus.",
                "address": "85 Koramangala 4th Block",
                "city": "Bengaluru",
                "license_number": "FSSAI-BLR-300912",
                "latitude": Decimal("12.935200"),
                "longitude": Decimal("77.624500"),
            },
        ]

        restaurants = []
        for spec in restaurants_spec:
            u, u_created = User.objects.get_or_create(
                email=spec["email"],
                defaults={
                    "full_name": spec["full_name"],
                    "role": User.Role.RESTAURANT,
                    "phone": spec["phone"],
                    "is_verified": True,
                },
            )
            if u_created:
                u.set_password(demo_password)
                u.save()
            prof, _ = RestaurantProfile.objects.get_or_create(
                user=u,
                defaults={
                    "name": spec["name"],
                    "description": spec["description"],
                    "address": spec["address"],
                    "city": spec["city"],
                    "phone": spec["phone"],
                    "license_number": spec["license_number"],
                    "latitude": spec["latitude"],
                    "longitude": spec["longitude"],
                },
            )
            restaurants.append(prof)

        # NGOs
        ngos_spec = [
            {
                "email": "hopekitchen@foodloop.org",
                "full_name": "Meera Sharma",
                "phone": "+91-99000-22001",
                "organization_name": "Hope Community Kitchen",
                "description": "Serving hot daily meals to shelters across central Bengaluru.",
                "registration_number": "NGO-KA-2019-4412",
                "address": "22 Shivajinagar Main Road",
                "city": "Bengaluru",
                "latitude": Decimal("12.985700"),
                "longitude": Decimal("77.605700"),
                "service_radius_km": 20,
            },
            {
                "email": "caremeals@foodloop.org",
                "full_name": "David Joseph",
                "phone": "+91-99000-22002",
                "organization_name": "CareMeals Foundation",
                "description": "Distributing rescued surplus food to schools and elder care homes.",
                "registration_number": "NGO-KA-2021-8834",
                "address": "9 Jayanagar 3rd Block",
                "city": "Bengaluru",
                "latitude": Decimal("12.929900"),
                "longitude": Decimal("77.583800"),
                "service_radius_km": 25,
            },
        ]

        ngos = []
        for spec in ngos_spec:
            u, u_created = User.objects.get_or_create(
                email=spec["email"],
                defaults={
                    "full_name": spec["full_name"],
                    "role": User.Role.NGO,
                    "phone": spec["phone"],
                    "is_verified": True,
                },
            )
            if u_created:
                u.set_password(demo_password)
                u.save()
            prof, _ = NGOProfile.objects.get_or_create(
                user=u,
                defaults={
                    "organization_name": spec["organization_name"],
                    "description": spec["description"],
                    "registration_number": spec["registration_number"],
                    "address": spec["address"],
                    "city": spec["city"],
                    "phone": spec["phone"],
                    "latitude": spec["latitude"],
                    "longitude": spec["longitude"],
                    "service_radius_km": spec["service_radius_km"],
                },
            )
            ngos.append(prof)

        if FoodDonation.objects.exists():
            self.stdout.write(self.style.WARNING("Donations already seeded. Skipping duplicate creation."))
            return

        # Active Donations
        d1 = FoodDonation.objects.create(
            restaurant=restaurants[0],
            food_name="Fresh Vegetable Biryani & Raita",
            category=FoodDonation.Category.COOKED_MEALS,
            description="Sealed catering trays from today's corporate lunch. Warm and freshly prepared.",
            total_quantity=Decimal("45.00"),
            available_quantity=Decimal("45.00"),
            unit=FoodDonation.Unit.MEALS,
            estimated_weight_kg=Decimal("20.25"),
            preparation_time=now - timedelta(hours=1),
            expiry_time=now + timedelta(hours=7),
            pickup_start_time=now,
            pickup_end_time=now + timedelta(hours=6),
            pickup_address=restaurants[0].address,
            latitude=restaurants[0].latitude,
            longitude=restaurants[0].longitude,
            status=FoodDonation.Status.AVAILABLE,
        )
        d2 = FoodDonation.objects.create(
            restaurant=restaurants[1],
            food_name="Assorted Sourdough & Multigrain Loaves",
            category=FoodDonation.Category.BAKERY,
            description="Unsold morning bake in hygienic paper bags.",
            total_quantity=Decimal("30.00"),
            available_quantity=Decimal("20.00"),
            unit=FoodDonation.Unit.ITEMS,
            estimated_weight_kg=Decimal("9.00"),
            preparation_time=now - timedelta(hours=3),
            expiry_time=now + timedelta(hours=18),
            pickup_start_time=now,
            pickup_end_time=now + timedelta(hours=12),
            pickup_address=restaurants[1].address,
            latitude=restaurants[1].latitude,
            longitude=restaurants[1].longitude,
            status=FoodDonation.Status.REQUESTED,
        )
        d3 = FoodDonation.objects.create(
            restaurant=restaurants[2],
            food_name="Paneer Curry & Steamed Rice Trays",
            category=FoodDonation.Category.COOKED_MEALS,
            description="Five sealed aluminum trays suitable for immediate community distribution.",
            total_quantity=Decimal("25.00"),
            available_quantity=Decimal("25.00"),
            unit=FoodDonation.Unit.KG,
            estimated_weight_kg=Decimal("25.00"),
            preparation_time=now - timedelta(minutes=45),
            expiry_time=now + timedelta(hours=5),
            pickup_start_time=now,
            pickup_end_time=now + timedelta(hours=4),
            pickup_address=restaurants[2].address,
            latitude=restaurants[2].latitude,
            longitude=restaurants[2].longitude,
            status=FoodDonation.Status.AVAILABLE,
        )
        d4 = FoodDonation.objects.create(
            restaurant=restaurants[0],
            food_name="Fresh Cut Fruit & Salad Boxes",
            category=FoodDonation.Category.PRODUCE,
            description="Chilled, sealed single-serve fruit bowls.",
            total_quantity=Decimal("20.00"),
            available_quantity=Decimal("20.00"),
            unit=FoodDonation.Unit.BOXES,
            estimated_weight_kg=Decimal("50.00"),
            preparation_time=now - timedelta(hours=2),
            expiry_time=now + timedelta(hours=10),
            pickup_start_time=now,
            pickup_end_time=now + timedelta(hours=8),
            pickup_address=restaurants[0].address,
            latitude=restaurants[0].latitude,
            longitude=restaurants[0].longitude,
            status=FoodDonation.Status.AVAILABLE,
        )
        # Completed donation for real dashboard analytics
        d5 = FoodDonation.objects.create(
            restaurant=restaurants[2],
            food_name="Dal Makhani & Jeera Rice",
            category=FoodDonation.Category.COOKED_MEALS,
            description="Delivered yesterday evening to Hope Community Kitchen.",
            total_quantity=Decimal("60.00"),
            available_quantity=Decimal("0.00"),
            unit=FoodDonation.Unit.MEALS,
            estimated_weight_kg=Decimal("27.00"),
            preparation_time=now - timedelta(days=1, hours=4),
            expiry_time=now - timedelta(hours=20),
            pickup_start_time=now - timedelta(days=1, hours=3),
            pickup_end_time=now - timedelta(hours=22),
            pickup_address=restaurants[2].address,
            latitude=restaurants[2].latitude,
            longitude=restaurants[2].longitude,
            status=FoodDonation.Status.COMPLETED,
        )
        # Expired donation for admin monitoring
        d6 = FoodDonation.objects.create(
            restaurant=restaurants[1],
            food_name="Plain Croissant Tray",
            category=FoodDonation.Category.BAKERY,
            description="Unclaimed morning tray past best-before window.",
            total_quantity=Decimal("15.00"),
            available_quantity=Decimal("15.00"),
            unit=FoodDonation.Unit.ITEMS,
            estimated_weight_kg=Decimal("4.50"),
            preparation_time=now - timedelta(days=2),
            expiry_time=now - timedelta(days=1),
            pickup_start_time=now - timedelta(days=2),
            pickup_end_time=now - timedelta(days=1, hours=2),
            pickup_address=restaurants[1].address,
            latitude=restaurants[1].latitude,
            longitude=restaurants[1].longitude,
            status=FoodDonation.Status.EXPIRED,
        )

        # Sample requests
        r1 = DonationRequest.objects.create(
            donation=d2,
            ngo=ngos[0],
            requested_quantity=Decimal("10.00"),
            intended_pickup_time=now + timedelta(hours=3),
            notes="Our volunteer van will arrive with insulated crates.",
            status=DonationRequest.Status.APPROVED,
        )
        r2 = DonationRequest.objects.create(
            donation=d2,
            ngo=ngos[1],
            requested_quantity=Decimal("10.00"),
            intended_pickup_time=now + timedelta(hours=4),
            notes="For our evening school program.",
            status=DonationRequest.Status.REQUESTED,
        )
        r3 = DonationRequest.objects.create(
            donation=d5,
            ngo=ngos[0],
            requested_quantity=Decimal("60.00"),
            intended_pickup_time=now - timedelta(days=1, hours=1),
            notes="Served at evening shelter dinner.",
            status=DonationRequest.Status.COMPLETED,
            picked_up_at=now - timedelta(days=1, hours=1),
            completed_at=now - timedelta(hours=23),
        )

        # Status history records
        for d in (d1, d2, d3, d4, d5, d6):
            DonationStatusHistory.objects.create(
                donation=d,
                from_status="",
                to_status=FoodDonation.Status.AVAILABLE,
                changed_by=d.restaurant.user,
                note="Donation listing created.",
            )
        DonationStatusHistory.objects.create(
            donation=d2,
            donation_request=r1,
            from_status=FoodDonation.Status.AVAILABLE,
            to_status=FoodDonation.Status.APPROVED,
            changed_by=restaurants[1].user,
            note="Approved 10.00 ITEMS for Hope Community Kitchen.",
        )
        DonationStatusHistory.objects.create(
            donation=d5,
            donation_request=r3,
            from_status=FoodDonation.Status.PICKED_UP,
            to_status=FoodDonation.Status.COMPLETED,
            changed_by=ngos[0].user,
            note="Delivered and verified at shelter.",
        )

        # Sample notifications
        Notification.objects.create(
            recipient=restaurants[1].user,
            notification_type=Notification.Type.NEW_REQUEST,
            title="New Food Donation Request",
            message="CareMeals Foundation requested 10.00 ITEMS of Assorted Sourdough & Multigrain Loaves.",
            related_donation_id=d2.id,
            related_request_id=r2.id,
        )
        Notification.objects.create(
            recipient=ngos[0].user,
            notification_type=Notification.Type.REQUEST_APPROVED,
            title="Donation Request Approved!",
            message="Your request for 10.00 ITEMS of Assorted Sourdough & Multigrain Loaves was approved.",
            related_donation_id=d2.id,
            related_request_id=r1.id,
        )

        self.stdout.write(
            self.style.SUCCESS(
                "Demo data seeded successfully!\n"
                f"Default password for demo accounts: {demo_password}\n"
                "  Admin:      admin@foodloop.org\n"
                "  Restaurant: greenbowl@foodloop.org / crustcraft@foodloop.org / spiceroute@foodloop.org\n"
                "  NGO:        hopekitchen@foodloop.org / caremeals@foodloop.org"
            )
        )
