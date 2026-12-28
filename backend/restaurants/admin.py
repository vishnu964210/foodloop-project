from django.contrib import admin
from .models import RestaurantProfile


@admin.register(RestaurantProfile)
class RestaurantProfileAdmin(admin.ModelAdmin):
    list_display = ("name", "city", "phone", "user", "created_at")
    search_fields = ("name", "city", "address", "user__email")
