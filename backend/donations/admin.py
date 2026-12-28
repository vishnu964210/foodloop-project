from django.contrib import admin
from .models import DonationRequest, DonationStatusHistory, FoodDonation


@admin.register(FoodDonation)
class FoodDonationAdmin(admin.ModelAdmin):
    list_display = ("food_name", "restaurant", "category", "available_quantity", "total_quantity", "status", "expiry_time")
    list_filter = ("status", "category", "unit")
    search_fields = ("food_name", "restaurant__name", "pickup_address")


@admin.register(DonationRequest)
class DonationRequestAdmin(admin.ModelAdmin):
    list_display = ("donation", "ngo", "requested_quantity", "status", "intended_pickup_time", "created_at")
    list_filter = ("status",)
    search_fields = ("donation__food_name", "ngo__organization_name")


@admin.register(DonationStatusHistory)
class DonationStatusHistoryAdmin(admin.ModelAdmin):
    list_display = ("donation", "from_status", "to_status", "changed_by", "created_at")
    list_filter = ("to_status",)
