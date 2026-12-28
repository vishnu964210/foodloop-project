from decimal import Decimal
from django.utils import timezone
from rest_framework import serializers

from .models import DonationRequest, DonationStatusHistory, FoodDonation
from .utils import estimate_weight_kg, validate_image_file


class DonationStatusHistorySerializer(serializers.ModelSerializer):
    changed_by_name = serializers.CharField(source="changed_by.full_name", read_only=True, default="System")

    class Meta:
        model = DonationStatusHistory
        fields = [
            "id",
            "donation",
            "donation_request",
            "from_status",
            "to_status",
            "changed_by",
            "changed_by_name",
            "note",
            "created_at",
        ]


class FoodDonationSerializer(serializers.ModelSerializer):
    restaurant_name = serializers.CharField(source="restaurant.name", read_only=True)
    restaurant_city = serializers.CharField(source="restaurant.city", read_only=True)
    restaurant_phone = serializers.CharField(source="restaurant.phone", read_only=True)
    distance_km = serializers.SerializerMethodField()
    image_url = serializers.SerializerMethodField()
    pending_requests_count = serializers.SerializerMethodField()
    is_expired = serializers.SerializerMethodField()

    class Meta:
        model = FoodDonation
        fields = [
            "id",
            "restaurant",
            "restaurant_name",
            "restaurant_city",
            "restaurant_phone",
            "food_name",
            "category",
            "description",
            "total_quantity",
            "available_quantity",
            "unit",
            "estimated_weight_kg",
            "image",
            "image_url",
            "preparation_time",
            "expiry_time",
            "pickup_start_time",
            "pickup_end_time",
            "pickup_address",
            "latitude",
            "longitude",
            "status",
            "is_expired",
            "distance_km",
            "pending_requests_count",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "restaurant",
            "available_quantity",
            "status",
            "created_at",
            "updated_at",
        ]

    def get_distance_km(self, obj):
        val = getattr(obj, "distance_km", None)
        return round(float(val), 2) if val is not None else None

    def get_image_url(self, obj):
        if not obj.image:
            return None
        request = self.context.get("request")
        if request:
            return request.build_absolute_uri(obj.image.url)
        return obj.image.url

    def get_pending_requests_count(self, obj):
        if hasattr(obj, "pending_requests_count_val"):
            return obj.pending_requests_count_val
        return obj.requests.filter(status=DonationRequest.Status.REQUESTED).count()

    def get_is_expired(self, obj):
        return obj.expiry_time <= timezone.now() or obj.status == FoodDonation.Status.EXPIRED

    def validate_image(self, value):
        return validate_image_file(value)

    def validate(self, attrs):
        prep = attrs.get("preparation_time", getattr(self.instance, "preparation_time", None))
        expiry = attrs.get("expiry_time", getattr(self.instance, "expiry_time", None))
        p_start = attrs.get("pickup_start_time", getattr(self.instance, "pickup_start_time", None))
        p_end = attrs.get("pickup_end_time", getattr(self.instance, "pickup_end_time", None))
        total_qty = attrs.get("total_quantity", getattr(self.instance, "total_quantity", None))

        if total_qty is not None and total_qty <= Decimal("0"):
            raise serializers.ValidationError({"total_quantity": "Quantity must be greater than zero."})

        if prep and expiry and expiry <= prep:
            raise serializers.ValidationError({"expiry_time": "Expiry time must be after preparation time."})

        if not self.instance and expiry and expiry <= timezone.now():
            raise serializers.ValidationError({"expiry_time": "Expiry time must be in the future."})

        if p_start and p_end and p_end < p_start:
            raise serializers.ValidationError(
                {"pickup_end_time": "Pickup end time must be on or after pickup start time."}
            )

        if self.instance and "total_quantity" in attrs:
            allocated = self.instance.total_quantity - self.instance.available_quantity
            if attrs["total_quantity"] < allocated:
                raise serializers.ValidationError(
                    {
                        "total_quantity": (
                            f"Cannot reduce total quantity below already allocated quantity ({allocated})."
                        )
                    }
                )
        return attrs

    def create(self, validated_data):
        total_qty = validated_data["total_quantity"]
        unit = validated_data.get("unit", FoodDonation.Unit.MEALS)
        validated_data["available_quantity"] = total_qty
        if not validated_data.get("estimated_weight_kg"):
            validated_data["estimated_weight_kg"] = Decimal(str(estimate_weight_kg(total_qty, unit)))
        return super().create(validated_data)

    def update(self, instance, validated_data):
        if "total_quantity" in validated_data:
            allocated = instance.total_quantity - instance.available_quantity
            instance.available_quantity = validated_data["total_quantity"] - allocated
        if "estimated_weight_kg" not in validated_data and (
            "total_quantity" in validated_data or "unit" in validated_data
        ):
            qty = validated_data.get("total_quantity", instance.total_quantity)
            unit = validated_data.get("unit", instance.unit)
            validated_data["estimated_weight_kg"] = Decimal(str(estimate_weight_kg(qty, unit)))
        return super().update(instance, validated_data)


class DonationRequestSerializer(serializers.ModelSerializer):
    donation_name = serializers.CharField(source="donation.food_name", read_only=True)
    donation_category = serializers.CharField(source="donation.category", read_only=True)
    donation_unit = serializers.CharField(source="donation.unit", read_only=True)
    donation_status = serializers.CharField(source="donation.status", read_only=True)
    donation_available_quantity = serializers.DecimalField(
        source="donation.available_quantity", max_digits=10, decimal_places=2, read_only=True
    )
    donation_expiry_time = serializers.DateTimeField(source="donation.expiry_time", read_only=True)
    pickup_address = serializers.CharField(source="donation.pickup_address", read_only=True)
    latitude = serializers.DecimalField(
        source="donation.latitude", max_digits=9, decimal_places=6, read_only=True
    )
    longitude = serializers.DecimalField(
        source="donation.longitude", max_digits=9, decimal_places=6, read_only=True
    )
    restaurant_name = serializers.CharField(source="donation.restaurant.name", read_only=True)
    restaurant_phone = serializers.CharField(source="donation.restaurant.phone", read_only=True)
    ngo_name = serializers.CharField(source="ngo.organization_name", read_only=True)
    ngo_phone = serializers.CharField(source="ngo.phone", read_only=True)
    ngo_city = serializers.CharField(source="ngo.city", read_only=True)
    image_url = serializers.SerializerMethodField()

    class Meta:
        model = DonationRequest
        fields = [
            "id",
            "donation",
            "donation_name",
            "donation_category",
            "donation_unit",
            "donation_status",
            "donation_available_quantity",
            "donation_expiry_time",
            "pickup_address",
            "latitude",
            "longitude",
            "image_url",
            "restaurant_name",
            "restaurant_phone",
            "ngo",
            "ngo_name",
            "ngo_phone",
            "ngo_city",
            "requested_quantity",
            "intended_pickup_time",
            "notes",
            "status",
            "rejection_reason",
            "picked_up_at",
            "completed_at",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "ngo",
            "status",
            "rejection_reason",
            "picked_up_at",
            "completed_at",
            "created_at",
            "updated_at",
        ]

    def get_image_url(self, obj):
        if not obj.donation.image:
            return None
        request = self.context.get("request")
        if request:
            return request.build_absolute_uri(obj.donation.image.url)
        return obj.donation.image.url

    def validate(self, attrs):
        donation = attrs.get("donation")
        qty = attrs.get("requested_quantity")
        pickup_time = attrs.get("intended_pickup_time")

        if donation.expiry_time <= timezone.now() or donation.status == FoodDonation.Status.EXPIRED:
            raise serializers.ValidationError("This donation has expired and can no longer be requested.")

        if donation.status not in (
            FoodDonation.Status.AVAILABLE,
            FoodDonation.Status.REQUESTED,
            FoodDonation.Status.APPROVED,
        ):
            raise serializers.ValidationError(
                f"This donation is currently {donation.status.lower()} and cannot accept requests."
            )

        if donation.available_quantity <= Decimal("0"):
            raise serializers.ValidationError("No remaining quantity is available for this donation.")

        if qty <= Decimal("0"):
            raise serializers.ValidationError({"requested_quantity": "Requested quantity must be positive."})

        if qty > donation.available_quantity:
            raise serializers.ValidationError(
                {
                    "requested_quantity": (
                        f"Requested quantity ({qty}) exceeds available quantity ({donation.available_quantity})."
                    )
                }
            )

        if pickup_time and pickup_time > donation.expiry_time:
            raise serializers.ValidationError(
                {"intended_pickup_time": "Intended pickup time must be before the donation expiry time."}
            )
        return attrs
