import math
import os
from datetime import timedelta

from django.conf import settings
from django.db import transaction
from django.utils import timezone
from PIL import Image
from rest_framework import serializers

from notifications.models import Notification
from notifications.services import create_notification


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Return great-circle distance between two coordinates in kilometers."""
    earth_radius_km = 6371.0
    d_lat = math.radians(lat2 - lat1)
    d_lon = math.radians(lon2 - lon1)
    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)

    a = (
        math.sin(d_lat / 2) ** 2
        + math.cos(phi1) * math.cos(phi2) * math.sin(d_lon / 2) ** 2
    )
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return earth_radius_km * c


def record_status_change(donation, from_status, to_status, changed_by=None, donation_request=None, note=""):
    from .models import DonationStatusHistory

    return DonationStatusHistory.objects.create(
        donation=donation,
        donation_request=donation_request,
        from_status=from_status or "",
        to_status=to_status,
        changed_by=changed_by,
        note=note[:255],
    )


def validate_image_file(file):
    if not file:
        return file
    ext = os.path.splitext(file.name)[1].lower()
    if ext not in settings.ALLOWED_IMAGE_EXTENSIONS:
        allowed = ", ".join(sorted(settings.ALLOWED_IMAGE_EXTENSIONS))
        raise serializers.ValidationError(f"Unsupported image format. Allowed: {allowed}")
    if file.size > settings.MAX_IMAGE_UPLOAD_BYTES:
        max_mb = settings.MAX_IMAGE_UPLOAD_BYTES // (1024 * 1024)
        raise serializers.ValidationError(f"Image size must not exceed {max_mb} MB.")
    try:
        img = Image.open(file)
        img.verify()
        file.seek(0)
    except Exception:
        raise serializers.ValidationError("Uploaded file is not a valid image.")
    return file


def expire_overdue_donations():
    """
    Lazily expire overdue open donations and send one-time expiring-soon alerts
    for donations within the next 2 hours.
    """
    from .models import DonationRequest, FoodDonation

    now = timezone.now()
    active_statuses = [
        FoodDonation.Status.AVAILABLE,
        FoodDonation.Status.REQUESTED,
        FoodDonation.Status.APPROVED,
    ]

    expired_qs = list(
        FoodDonation.objects.select_related("restaurant", "restaurant__user").filter(
            status__in=active_statuses,
            expiry_time__lte=now,
        )
    )
    if expired_qs:
        with transaction.atomic():
            for donation in expired_qs:
                old_status = donation.status
                donation.status = FoodDonation.Status.EXPIRED
                donation.save(update_fields=["status", "updated_at"])
                record_status_change(
                    donation=donation,
                    from_status=old_status,
                    to_status=FoodDonation.Status.EXPIRED,
                    note="Automatically marked expired after expiry time.",
                )
                # Reject any still-pending requests for expired donation
                pending = donation.requests.select_related("ngo", "ngo__user").filter(
                    status=DonationRequest.Status.REQUESTED
                )
                for req in pending:
                    req.status = DonationRequest.Status.REJECTED
                    req.rejection_reason = "Donation expired before approval."
                    req.save(update_fields=["status", "rejection_reason", "updated_at"])
                    create_notification(
                        recipient=req.ngo.user,
                        notification_type=Notification.Type.REQUEST_REJECTED,
                        title="Request Closed — Donation Expired",
                        message=f"Your request for {donation.food_name} was closed because the donation expired.",
                        related_donation_id=donation.id,
                        related_request_id=req.id,
                    )

    # Notify restaurant owners once for donations expiring within 2 hours
    soon_cutoff = now + timedelta(hours=2)
    expiring_soon = list(
        FoodDonation.objects.select_related("restaurant", "restaurant__user").filter(
            status__in=[FoodDonation.Status.AVAILABLE, FoodDonation.Status.REQUESTED],
            available_quantity__gt=0,
            expiry_time__gt=now,
            expiry_time__lte=soon_cutoff,
            expiry_notified=False,
        )
    )
    for donation in expiring_soon:
        donation.expiry_notified = True
        donation.save(update_fields=["expiry_notified", "updated_at"])
        create_notification(
            recipient=donation.restaurant.user,
            notification_type=Notification.Type.DONATION_EXPIRING,
            title="Donation Expiring Soon",
            message=(
                f"{donation.food_name} ({donation.available_quantity} {donation.unit} left) "
                f"expires within 2 hours."
            ),
            related_donation_id=donation.id,
        )


def estimate_weight_kg(quantity, unit):
    qty = float(quantity)
    factors = {
        "KG": 1.0,
        "LITERS": 1.0,
        "MEALS": 0.45,
        "BOXES": 2.5,
        "ITEMS": 0.3,
    }
    return round(qty * factors.get(unit, 0.45), 2)
