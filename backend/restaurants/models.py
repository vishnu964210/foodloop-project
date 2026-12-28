from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models


class RestaurantProfile(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="restaurant_profile",
    )
    name = models.CharField(max_length=200)
    description = models.TextField(blank=True, default="")
    address = models.CharField(max_length=300)
    city = models.CharField(max_length=100, db_index=True)
    phone = models.CharField(max_length=30)
    license_number = models.CharField(max_length=100, blank=True, default="")
    latitude = models.DecimalField(
        max_digits=9,
        decimal_places=6,
        validators=[MinValueValidator(-90), MaxValueValidator(90)],
    )
    longitude = models.DecimalField(
        max_digits=9,
        decimal_places=6,
        validators=[MinValueValidator(-180), MaxValueValidator(180)],
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["name"]
        indexes = [
            models.Index(fields=["city"]),
            models.Index(fields=["latitude", "longitude"]),
        ]

    def __str__(self):
        return self.name
