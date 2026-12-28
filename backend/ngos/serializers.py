from rest_framework import serializers
from .models import NGOProfile


class NGOProfileSerializer(serializers.ModelSerializer):
    email = serializers.EmailField(source="user.email", read_only=True)
    contact_name = serializers.CharField(source="user.full_name", read_only=True)
    is_verified = serializers.BooleanField(source="user.is_verified", read_only=True)
    is_active = serializers.BooleanField(source="user.is_active", read_only=True)
    total_requests = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = NGOProfile
        fields = [
            "id",
            "user",
            "email",
            "contact_name",
            "is_verified",
            "is_active",
            "organization_name",
            "description",
            "registration_number",
            "address",
            "city",
            "phone",
            "latitude",
            "longitude",
            "service_radius_km",
            "total_requests",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "user", "created_at", "updated_at"]
