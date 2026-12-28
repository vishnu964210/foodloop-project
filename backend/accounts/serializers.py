from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.db import transaction
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from ngos.models import NGOProfile
from ngos.serializers import NGOProfileSerializer
from restaurants.models import RestaurantProfile
from restaurants.serializers import RestaurantProfileSerializer
from .models import ContactInquiry

User = get_user_model()


class UserSerializer(serializers.ModelSerializer):
    restaurant_profile = RestaurantProfileSerializer(read_only=True)
    ngo_profile = NGOProfileSerializer(read_only=True)

    class Meta:
        model = User
        fields = [
            "id",
            "email",
            "full_name",
            "role",
            "phone",
            "is_verified",
            "is_active",
            "restaurant_profile",
            "ngo_profile",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "email", "role", "is_verified", "is_active", "created_at", "updated_at"]


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)
    confirm_password = serializers.CharField(write_only=True)
    # Optional organization fields created atomically during registration
    organization_name = serializers.CharField(write_only=True, required=False, allow_blank=True)
    address = serializers.CharField(write_only=True, required=False, allow_blank=True)
    city = serializers.CharField(write_only=True, required=False, allow_blank=True)
    latitude = serializers.DecimalField(
        write_only=True, required=False, max_digits=9, decimal_places=6
    )
    longitude = serializers.DecimalField(
        write_only=True, required=False, max_digits=9, decimal_places=6
    )
    license_number = serializers.CharField(write_only=True, required=False, allow_blank=True)
    service_radius_km = serializers.IntegerField(write_only=True, required=False, min_value=1, max_value=500)

    class Meta:
        model = User
        fields = [
            "email",
            "full_name",
            "phone",
            "role",
            "password",
            "confirm_password",
            "organization_name",
            "address",
            "city",
            "latitude",
            "longitude",
            "license_number",
            "service_radius_km",
        ]

    def validate_email(self, value):
        normalized = value.lower().strip()
        if User.objects.filter(email=normalized).exists():
            raise serializers.ValidationError("An account with this email already exists.")
        return normalized

    def validate_role(self, value):
        if value not in (User.Role.RESTAURANT, User.Role.NGO):
            raise serializers.ValidationError("Self-registration is only allowed for RESTAURANT or NGO roles.")
        return value

    def validate(self, attrs):
        if attrs["password"] != attrs["confirm_password"]:
            raise serializers.ValidationError({"confirm_password": "Passwords do not match."})
        validate_password(attrs["password"])
        return attrs

    def create(self, validated_data):
        org_name = validated_data.pop("organization_name", "").strip()
        address = validated_data.pop("address", "").strip()
        city = validated_data.pop("city", "").strip()
        lat = validated_data.pop("latitude", None)
        lng = validated_data.pop("longitude", None)
        license_no = validated_data.pop("license_number", "").strip()
        service_radius = validated_data.pop("service_radius_km", 25)
        validated_data.pop("confirm_password", None)
        password = validated_data.pop("password")

        with transaction.atomic():
            user = User.objects.create_user(password=password, **validated_data)
            if org_name and address and city and lat is not None and lng is not None:
                if user.role == User.Role.RESTAURANT:
                    RestaurantProfile.objects.create(
                        user=user,
                        name=org_name,
                        address=address,
                        city=city,
                        phone=user.phone or "N/A",
                        license_number=license_no,
                        latitude=lat,
                        longitude=lng,
                    )
                elif user.role == User.Role.NGO:
                    NGOProfile.objects.create(
                        user=user,
                        organization_name=org_name,
                        address=address,
                        city=city,
                        phone=user.phone or "N/A",
                        registration_number=license_no,
                        latitude=lat,
                        longitude=lng,
                        service_radius_km=service_radius,
                    )
        return user


class EmailTokenObtainPairSerializer(TokenObtainPairSerializer):
    username_field = User.USERNAME_FIELD

    def validate(self, attrs):
        if attrs.get("email"):
            attrs["email"] = attrs["email"].lower().strip()
        data = super().validate(attrs)
        data["user"] = UserSerializer(self.user).data
        return data


class ChangePasswordSerializer(serializers.Serializer):
    old_password = serializers.CharField(required=True)
    new_password = serializers.CharField(required=True, min_length=8)

    def validate_new_password(self, value):
        validate_password(value)
        return value


class AdminUserSerializer(serializers.ModelSerializer):
    organization_name = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            "id",
            "email",
            "full_name",
            "role",
            "phone",
            "is_verified",
            "is_active",
            "organization_name",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "email", "created_at", "updated_at"]

    def get_organization_name(self, obj):
        if hasattr(obj, "restaurant_profile"):
            return obj.restaurant_profile.name
        if hasattr(obj, "ngo_profile"):
            return obj.ngo_profile.organization_name
        return None


class ContactInquirySerializer(serializers.ModelSerializer):
    class Meta:
        model = ContactInquiry
        fields = ["id", "name", "email", "subject", "message", "created_at"]
        read_only_fields = ["id", "created_at"]
