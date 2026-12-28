from rest_framework import serializers
from .models import RestaurantProfile


class RestaurantProfileSerializer(serializers.ModelSerializer):
    email = serializers.EmailField(source="user.email", read_only=True)
    owner_name = serializers.CharField(source="user.full_name", read_only=True)
    is_verified = serializers.BooleanField(source="user.is_verified", read_only=True)
    is_active = serializers.BooleanField(source="user.is_active", read_only=True)
    total_donations = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = RestaurantProfile
        fields = [
            "id",
            "user",
            "email",
            "owner_name",
            "is_verified",
            "is_active",
            "name",
            "description",
            "address",
            "city",
            "phone",
            "license_number",
            "latitude",
            "longitude",
            "total_donations",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "user", "created_at", "updated_at"]
