from django.contrib import admin
from .models import NGOProfile


@admin.register(NGOProfile)
class NGOProfileAdmin(admin.ModelAdmin):
    list_display = ("organization_name", "city", "phone", "service_radius_km", "user", "created_at")
    search_fields = ("organization_name", "city", "address", "user__email")
