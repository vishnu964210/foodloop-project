from decimal import Decimal
from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.db.models import F, Q


class FoodDonation(models.Model):
    class Category(models.TextChoices):
        COOKED_MEALS = "COOKED_MEALS", "Cooked Meals"
        BAKERY = "BAKERY", "Bakery & Bread"
        PRODUCE = "PRODUCE", "Fresh Produce"
        DAIRY = "DAIRY", "Dairy & Eggs"
        PACKAGED = "PACKAGED", "Packaged Food"
        BEVERAGES = "BEVERAGES", "Beverages"
        OTHER = "OTHER", "Other"

    class Unit(models.TextChoices):
        MEALS = "MEALS", "Meals"
        KG = "KG", "Kilograms"
        BOXES = "BOXES", "Boxes"
        LITERS = "LITERS", "Liters"
        ITEMS = "ITEMS", "Items"

    class Status(models.TextChoices):
        AVAILABLE = "AVAILABLE", "Available"
        REQUESTED = "REQUESTED", "Requested"
        APPROVED = "APPROVED", "Approved"
        PICKED_UP = "PICKED_UP", "Picked Up"
        COMPLETED = "COMPLETED", "Completed"
        REJECTED = "REJECTED", "Rejected"
        CANCELLED = "CANCELLED", "Cancelled"
        EXPIRED = "EXPIRED", "Expired"

    restaurant = models.ForeignKey(
        "restaurants.RestaurantProfile",
        on_delete=models.CASCADE,
        related_name="donations",
    )
    food_name = models.CharField(max_length=200)
    category = models.CharField(max_length=30, choices=Category.choices, db_index=True)
    description = models.TextField(blank=True, default="")
    total_quantity = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(Decimal("0.01"))],
    )
    available_quantity = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(Decimal("0.00"))],
    )
    unit = models.CharField(max_length=20, choices=Unit.choices, default=Unit.MEALS)
    estimated_weight_kg = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=Decimal("0.00"),
        validators=[MinValueValidator(Decimal("0.00"))],
    )
    image = models.ImageField(upload_to="donations/%Y/%m/", null=True, blank=True)
    preparation_time = models.DateTimeField()
    expiry_time = models.DateTimeField(db_index=True)
    pickup_start_time = models.DateTimeField()
    pickup_end_time = models.DateTimeField()
    pickup_address = models.CharField(max_length=300)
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
    status = models.CharField(
        max_length=20, choices=Status.choices, default=Status.AVAILABLE, db_index=True
    )
    expiry_notified = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["status", "expiry_time"]),
            models.Index(fields=["latitude", "longitude"]),
            models.Index(fields=["restaurant", "status"]),
        ]
        constraints = [
            models.CheckConstraint(
                condition=Q(total_quantity__gt=0),
                name="donation_total_qty_gt_zero",
            ),
            models.CheckConstraint(
                condition=Q(available_quantity__gte=0),
                name="donation_avail_qty_gte_zero",
            ),
            models.CheckConstraint(
                condition=Q(available_quantity__lte=F("total_quantity")),
                name="donation_avail_lte_total",
            ),
        ]

    def clean(self):
        if self.available_quantity is not None and self.total_quantity is not None:
            if self.available_quantity > self.total_quantity:
                raise ValidationError("Available quantity cannot exceed total quantity.")
        if self.preparation_time and self.expiry_time and self.expiry_time <= self.preparation_time:
            raise ValidationError("Expiry time must be after preparation time.")
        if self.pickup_start_time and self.pickup_end_time and self.pickup_end_time < self.pickup_start_time:
            raise ValidationError("Pickup end time must be on or after pickup start time.")

    def __str__(self):
        return f"{self.food_name} ({self.available_quantity}/{self.total_quantity} {self.unit})"


class DonationRequest(models.Model):
    class Status(models.TextChoices):
        REQUESTED = "REQUESTED", "Requested"
        APPROVED = "APPROVED", "Approved"
        REJECTED = "REJECTED", "Rejected"
        PICKED_UP = "PICKED_UP", "Picked Up"
        COMPLETED = "COMPLETED", "Completed"
        CANCELLED = "CANCELLED", "Cancelled"

    donation = models.ForeignKey(
        FoodDonation,
        on_delete=models.CASCADE,
        related_name="requests",
    )
    ngo = models.ForeignKey(
        "ngos.NGOProfile",
        on_delete=models.CASCADE,
        related_name="requests",
    )
    requested_quantity = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(Decimal("0.01"))],
    )
    intended_pickup_time = models.DateTimeField()
    notes = models.TextField(blank=True, default="")
    status = models.CharField(
        max_length=20, choices=Status.choices, default=Status.REQUESTED, db_index=True
    )
    rejection_reason = models.TextField(blank=True, default="")
    picked_up_at = models.DateTimeField(null=True, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["donation", "status"]),
            models.Index(fields=["ngo", "status"]),
        ]
        constraints = [
            models.CheckConstraint(
                condition=Q(requested_quantity__gt=0),
                name="request_qty_gt_zero",
            ),
        ]

    def __str__(self):
        return f"{self.ngo.organization_name} -> {self.donation.food_name} ({self.requested_quantity})"


class DonationStatusHistory(models.Model):
    donation = models.ForeignKey(
        FoodDonation,
        on_delete=models.CASCADE,
        related_name="status_history",
    )
    donation_request = models.ForeignKey(
        DonationRequest,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="status_history",
    )
    from_status = models.CharField(max_length=20, blank=True, default="")
    to_status = models.CharField(max_length=20)
    changed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="status_changes",
    )
    note = models.CharField(max_length=255, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name_plural = "Donation status histories"

    def __str__(self):
        return f"Donation #{self.donation_id}: {self.from_status or 'NEW'} -> {self.to_status}"
