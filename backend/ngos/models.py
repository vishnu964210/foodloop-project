from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models


class NGOProfile(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="ngo_profile",
    )
    organization_name = models.CharField(max_length=200)
    description = models.TextField(blank=True, default="")
    registration_number = models.CharField(max_length=100, blank=True, default="")
    address = models.CharField(max_length=300)
    city = models.CharField(max_length=100, db_index=True)
    phone = models.CharField(max_length=30)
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
    service_radius_km = models.PositiveIntegerField(
        default=25,
        validators=[MinValueValidator(1), MaxValueValidator(500)],
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["organization_name"]
        verbose_name = "NGO profile"
        verbose_name_plural = "NGO profiles"
        indexes = [
            models.Index(fields=["city"]),
            models.Index(fields=["latitude", "longitude"]),
        ]

    def __str__(self):
        return self.organization_name
